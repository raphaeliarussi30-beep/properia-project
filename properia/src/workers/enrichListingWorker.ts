import "dotenv/config";
import { randomUUID } from "crypto";
import { Worker } from "bullmq";
import IORedis from "ioredis";

import { REDIS_URL } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/logging/elk";
import {
  ENRICH_LISTING_QUEUE,
  type EnrichListingJob,
} from "@/lib/queue/enrichListingQueue";
import {
  buildPoiEmbeddingText,
  validatePoiSummary,
  validateSignals,
  type GptSignalsV1,
} from "@/lib/listings/enrichment";
import { resolvePoiCategory } from "@/lib/pois/categoryMapper";
import { analyzeImagesWithGPT5Nano } from "@/lib/ai/analyzeImagesWithGPT5Nano";
import { generateAndUpsertListingEmbedding } from "@/services/embeddingsService";

const connection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";
const POI_LINK_RADIUS_M = 1000;
const MAX_POIS_PER_SOURCE_CATEGORY = 5;

const toShortError = (error: unknown) => {
  if (error instanceof Error) return error.message.slice(0, 200);
  return "unknown_error";
};

const updateStatus = async (
  listingId: string,
  data: {
    enrichmentStatus: string;
    enrichmentError?: string | null;
    enrichmentUpdatedAt?: Date;
    enrichmentAttempts?: { increment: number };
  }
) => {
  await prisma.listing.update({
    where: { id: listingId },
    data,
  });
};

type PoiApiItem = {
  osmRef: string;
  name: string;
  sourceCategory: string | null;
  type: string;
  distance: number;
  lat: number;
  lng: number;
  tags?: Record<string, string>;
};

const fetchPoiData = async (lat: number, lng: number) => {
  const url = new URL("/api/pois", APP_URL);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lng", String(lng));
  url.searchParams.set("includeRaw", "true");
  url.searchParams.set("radius", String(POI_LINK_RADIUS_M));
  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error("poi_fetch_failed");
  }
  const data = (await response.json()) as unknown;
  const summaryRaw =
    data && typeof data === "object" && "summary" in data
      ? (data as { summary: unknown }).summary
      : data;
  const summary = validatePoiSummary(summaryRaw);
  const pois = Array.isArray((data as { pois?: unknown })?.pois)
    ? ((data as { pois: PoiApiItem[] }).pois ?? [])
    : [];
  return { summary, pois };
};

const normalizePoiTags = (poi: PoiApiItem) => {
  const pairs = Object.entries(poi.tags ?? {}).map(([k, v]) => `${k}=${v}`);
  const set = new Set<string>(pairs);
  set.add(`osm_ref=${poi.osmRef}`);
  if (poi.sourceCategory) {
    set.add(`source_category=${poi.sourceCategory}`);
  }
  return Array.from(set);
};

const findExistingPoiId = async (poi: PoiApiItem, category: string) => {
  const byOsmRef = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `SELECT id FROM poi WHERE $1 = ANY(tags) LIMIT 1`,
    `osm_ref=${poi.osmRef}`
  );
  if (byOsmRef.length) return byOsmRef[0].id;

  const byNameAndLocation = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
    `
      SELECT id
      FROM poi
      WHERE category = $1
        AND lower(name) = lower($2)
        AND abs(latitude - $3) < 0.0002
        AND abs(longitude - $4) < 0.0002
      LIMIT 1
    `,
    category,
    poi.name,
    poi.lat,
    poi.lng
  );
  return byNameAndLocation[0]?.id ?? null;
};

const ensurePoiAndLinkToListing = async (listingId: string, poi: PoiApiItem) => {
  const category = resolvePoiCategory({
    type: poi.type,
    sourceCategory: poi.sourceCategory,
    tags: poi.tags,
  });
  const tags = normalizePoiTags(poi);
  let poiId = await findExistingPoiId(poi, category);

  if (!poiId) {
    poiId = randomUUID();
    const brand = typeof poi.tags?.brand === "string" ? poi.tags.brand : null;
    await prisma.$executeRawUnsafe(
      `
        INSERT INTO poi
          (id, name, category, tags, brand, description, latitude, longitude, geom, embedding)
        VALUES
          ($1, $2, $3, $4, $5, $6, $7, $8,
          ST_SetSRID(ST_MakePoint($8, $7), 4326)::geography,
          ARRAY_FILL(0::float4, ARRAY[768])::vector)
      `,
      poiId,
      poi.name,
      category,
      tags,
      brand,
      null,
      poi.lat,
      poi.lng
    );
  } else {
    await prisma.$executeRawUnsafe(
      `
        UPDATE poi
        SET tags = (
          SELECT ARRAY(SELECT DISTINCT unnest(coalesce(tags, ARRAY[]::text[]) || $2::text[]))
        ),
        category = CASE WHEN category = 'other' AND $3 <> 'other' THEN $3 ELSE category END
        WHERE id = $1
      `,
      poiId,
      tags,
      category
    );
  }

  await prisma.$executeRawUnsafe(
    `
      INSERT INTO listing_poi (listing_id, poi_id, distance_m)
      VALUES ($1, $2, $3)
      ON CONFLICT (listing_id, poi_id)
      DO UPDATE SET distance_m = EXCLUDED.distance_m
    `,
    listingId,
    poiId,
    Math.max(0, Math.round(poi.distance))
  );
};

const upsertListingPoisFromRaw = async (listingId: string, pois: PoiApiItem[]) => {
  const uniqueByOsm = new Map<string, PoiApiItem>();
  pois
    .filter((poi) => Number.isFinite(poi.distance) && poi.distance <= POI_LINK_RADIUS_M)
    .forEach((poi) => {
      const existing = uniqueByOsm.get(poi.osmRef);
      if (!existing || poi.distance < existing.distance) {
        uniqueByOsm.set(poi.osmRef, poi);
      }
    });

  const grouped = new Map<string, PoiApiItem[]>();
  Array.from(uniqueByOsm.values()).forEach((poi) => {
    const groupCategory = resolvePoiCategory({
      type: poi.type,
      sourceCategory: poi.sourceCategory,
      tags: poi.tags,
    });
    if (groupCategory === "other") return;
    const list = grouped.get(groupCategory) ?? [];
    list.push(poi);
    grouped.set(groupCategory, list);
  });

  const selected: PoiApiItem[] = [];
  for (const list of grouped.values()) {
    selected.push(
      ...list.sort((a, b) => a.distance - b.distance).slice(0, MAX_POIS_PER_SOURCE_CATEGORY)
    );
  }

  await prisma.$executeRawUnsafe(`DELETE FROM listing_poi WHERE listing_id = $1`, listingId);
  for (const poi of selected) {
    await ensurePoiAndLinkToListing(listingId, poi);
  }
};

const normalizeSignals = (signals: GptSignalsV1) => {
  if (signals.r > 0.7 && signals.nr > 0.7) {
    return { ...signals, c: Math.max(0, signals.c * 0.5) };
  }
  return signals;
};

const validateEmbeddingText = (
  text: string,
  hasPoiData: boolean,
  minIntentions: number
) => {
  const lower = text.toLowerCase();
  if (/\d/.test(text)) return "embedding_text_contains_numbers";
  if (text.includes("_ausente") || text.includes("_fraco")) {
    return "embedding_text_contains_disallowed_tags";
  }
  if (lower.includes("listing_type:")) {
    return "embedding_text_contains_listing_type";
  }
  const banned = [
    "baseado em pontos de interesse agregados",
    "variam conforme o entorno",
    "depende do local",
    "na envolvente",
    "contexto de localização",
  ];
  if (banned.some((phrase) => lower.includes(phrase))) {
    return "embedding_text_contains_banned_phrases";
  }
  const forbiddenTerms = [
    "propertytype",
    "typology",
    "garagem",
    "condição",
    "titulo",
    "título",
  ];
  if (forbiddenTerms.some((term) => lower.includes(term))) {
    return "embedding_text_contains_forbidden_listing_terms";
  }

  const rawLines = text.split("\n").map((line) => line.trim());
  const textLines = rawLines.filter(Boolean);
  const firstTagIndex = rawLines.findIndex((line) => line.includes(":"));
  const sentenceBlock =
    firstTagIndex > 0 ? rawLines.slice(0, firstTagIndex).join(" ").trim() : "";
  if (sentenceBlock && sentenceBlock.includes(":")) {
    return "embedding_text_contains_colon_in_sentences";
  }
  const tagLines = textLines.filter((line) => line.includes(":"));
  const intentionCount = tagLines.filter((line) => line.startsWith("intenção:")).length;
  if (hasPoiData && intentionCount < minIntentions) {
    return "embedding_text_missing_intention_tags";
  }

  const sentenceCount = sentenceBlock
    .split(".")
    .map((s) => s.trim())
    .filter(Boolean).length;
  if (hasPoiData && sentenceCount === 0) {
    return "embedding_text_missing_sentences";
  }
  if (sentenceCount < 2 || sentenceCount > 4) {
    return "embedding_text_invalid_sentence_count";
  }

  const invalidTagLine = textLines
    .filter((line) => line.includes(":"))
    .find((line) => line.includes(": "));
  if (invalidTagLine) {
    return "embedding_text_invalid_tag_spacing";
  }

  return null;
};

const defaultSignals = (): GptSignalsV1 => ({
  v: 1,
  r: 0,
  nr: 0,
  m: 0,
  b: 0,
  k: 0,
  ba: 0,
  os: 0,
  iq: 0,
  c: 0,
});

const isFetchableImage = (url: string) =>
  url.startsWith("http://") ||
  url.startsWith("https://") ||
  url.startsWith("data:");

const worker = new Worker<EnrichListingJob>(
  ENRICH_LISTING_QUEUE,
  async (job) => {
    const listingId = job.data.listingId;
    logEvent({ event: "enrich_start", listingId });

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: {
        id: true,
        title: true,
        description: true,
        location: true,
        address: true,
        price: true,
        condoFee: true,
        imi: true,
        rooms: true,
        baths: true,
        area: true,
        floor: true,
        yearBuilt: true,
        offerType: true,
        propertyType: true,
        energy: true,
        features: true,
        tags: true,
        images: true,
        latitude: true,
        longitude: true,
      },
    });

    if (!listing) {
      logEvent({ event: "enrich_missing", listingId });
      return;
    }

    await updateStatus(listingId, {
      enrichmentStatus: "PROCESSING",
      enrichmentAttempts: { increment: 1 },
      enrichmentUpdatedAt: new Date(),
      enrichmentError: null,
    });

    try {
      if (!listing.images?.length) {
        throw new Error("missing_images");
      }
      if (!Number.isFinite(listing.latitude) || !Number.isFinite(listing.longitude)) {
        throw new Error("missing_coordinates");
      }

      const validImages = (listing.images ?? []).filter(isFetchableImage);
      let validatedSignals: GptSignalsV1;
      if (validImages.length) {
        const rawSignals = await analyzeImagesWithGPT5Nano({
          images: validImages,
          title: listing.title,
          description: listing.description,
        });
        validatedSignals = normalizeSignals(validateSignals(rawSignals));
      } else {
        validatedSignals = defaultSignals();
        logEvent({ event: "enrich_gpt_skipped", listingId });
      }
      await prisma.listingSignals.upsert({
        where: { listingId },
        create: { listingId, ...validatedSignals },
        update: { ...validatedSignals },
      });
      logEvent({ event: "enrich_gpt_ok", listingId });

      const poiData = await fetchPoiData(listing.latitude, listing.longitude);
      await prisma.listingPoiSummary.upsert({
        where: { listingId },
        create: { listingId, ...poiData.summary },
        update: { ...poiData.summary },
      });
      await upsertListingPoisFromRaw(listingId, poiData.pois);
      logEvent({ event: "enrich_poi_ok", listingId });

      try {
        const storedPoiSummary = await prisma.listingPoiSummary.findUnique({
          where: { listingId },
        });

        const { aiEmbeddingText, aiEmbeddingMissing } = buildPoiEmbeddingText(
          storedPoiSummary ?? {}
        );

        const poiKeys = [
          "mt",
          "tr",
          "bs",
          "tb",
          "hw",
          "cy1",
          "sp",
          "ph",
          "cm",
          "sh",
          "po",
          "bn",
          "cl",
          "sc",
          "cr",
          "un",
          "lb",
          "rs1",
          "cf1",
          "br1",
          "nt1",
          "cn",
          "th",
          "ms",
          "pk",
          "pk1",
          "gy",
          "be",
          "rv",
          "hs",
          "vt",
        ] as const;
        const countKeys = new Set(["pk1", "rs1", "cf1", "br1", "nt1", "cy1"]);
        const meaningfulPoiKeys = poiKeys.filter((key) => {
          const value = (storedPoiSummary as Record<string, unknown>)?.[key];
          if (typeof value !== "number" || !Number.isFinite(value)) return false;
          if (countKeys.has(key)) {
            return value > 0;
          }
          return value > 0 && value < 99_999;
        });
        const hasPoiData = meaningfulPoiKeys.length > 0;
        const expectedIntentions = hasPoiData
          ? Math.min(6, Math.max(2, Math.ceil(meaningfulPoiKeys.length / 4)))
          : 0;
        const validationError = validateEmbeddingText(
          aiEmbeddingText,
          hasPoiData,
          expectedIntentions
        );
        if (validationError) {
          await updateStatus(listingId, {
            enrichmentStatus: "ERROR",
            enrichmentUpdatedAt: new Date(),
            enrichmentError: validationError,
          });
          logEvent({
            event: "enrich_embedding_invalid",
            listingId,
            message: validationError,
          });
          return;
        }

        await generateAndUpsertListingEmbedding({ listingId, aiEmbeddingText });
        logEvent({ event: "enrich_embedding_ok", listingId });

        await prisma.listing.update({
          where: { id: listingId },
          data: {
            aiEmbeddingText,
            aiEmbeddingMissing,
            enrichmentStatus: "DONE",
            enrichmentUpdatedAt: new Date(),
            enrichmentError: null,
          },
        });

        logEvent({ event: "enrich_done", listingId });
      } catch (error) {
        logEvent({ event: "enrich_embedding_error", listingId, message: toShortError(error) });
        throw error;
      }
    } catch (error) {
      const message = toShortError(error);
      await updateStatus(listingId, {
        enrichmentStatus: "ERROR",
        enrichmentUpdatedAt: new Date(),
        enrichmentError: message,
      });
      logEvent({ event: "enrich_error", listingId, message });
      throw error;
    }
  },
  { connection }
);

worker.on("failed", (job, error) => {
  logEvent({
    event: "enrich_failed",
    listingId: job?.data?.listingId,
    message: error.message,
  });
});

process.on("SIGINT", async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await worker.close();
  await connection.quit();
  process.exit(0);
});
