import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { listListings } from "@/services/listingsService";
import { prisma } from "@/lib/prisma";
import { buildUniqueSlug } from "@/lib/slug";
import { LocalStubEmbeddingProvider } from "@/lib/embedding/provider";
import { logEvent } from "@/lib/logging/elk";
import {
  buildEmbeddingText,
  buildListingFingerprint,
  normalizeListingPayload,
  type ListingPayload,
} from "@/lib/listings/ingestion";

function parseNumber(value: string | null) {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function parseRooms(value: string | null) {
  if (!value) return undefined;
  const parts = value.split(",").map((item) => item.trim());
  const rooms = parts.flatMap((item) => {
    if (!item) return [];
    if (/\d+\s*\+/.test(item)) {
      const baseMatch = item.match(/\d+/);
      const base = baseMatch ? Number(baseMatch[0]) : null;
      if (base === null || Number.isNaN(base)) return [];
      const max = Math.max(base, 10);
      return Array.from({ length: max - base + 1 }, (_, idx) => base + idx);
    }
    const rangeMatch = item.match(/(\d+)\s*-\s*(\d+)/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (Number.isNaN(start) || Number.isNaN(end)) return [];
      const [min, max] = start <= end ? [start, end] : [end, start];
      return Array.from({ length: max - min + 1 }, (_, idx) => min + idx);
    }
    const matches = item.match(/\d+/g);
    if (!matches) return [];
    return matches.map((match) => Number(match)).filter(Number.isFinite);
  });
  const unique = Array.from(new Set(rooms)).filter(
    (item) => Number.isFinite(item) && item >= 0
  );
  return unique.length ? unique : undefined;
}

function parseList(value: string | null) {
  if (!value) return undefined;
  const items = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length ? items : undefined;
}

function parseSort(value: string | null) {
  if (!value) return "relevance";
  const allowed = new Set(["relevance", "price_asc", "price_desc", "newest"]);
  return allowed.has(value) ? value : "relevance";
}

const REQUIRED_FIELDS: Array<keyof ListingPayload> = [
  "title",
  "location",
  "address",
  "price",
  "details",
  "description",
  "rooms",
  "baths",
  "area",
  "latitude",
  "longitude",
];

const validateListingPayload = (payload: Partial<ListingPayload>) => {
  const errors: string[] = [];
  REQUIRED_FIELDS.forEach((field) => {
    if (payload[field] === undefined || payload[field] === null) {
      errors.push(`Missing field: ${field}`);
    }
  });
  return errors;
};

const upsertListingEmbedding = async (
  listingId: string,
  embedding: number[],
  model: string
) => {
  const vectorLiteral = `[${embedding.join(",")}]`;
  await prisma.$executeRawUnsafe(
    `
    INSERT INTO "ListingEmbedding" ("listingId", "embedding", "model", "createdAt", "updatedAt")
    VALUES ($1, $2::vector, $3, NOW(), NOW())
    ON CONFLICT ("listingId")
    DO UPDATE SET "embedding" = EXCLUDED."embedding",
                  "model" = EXCLUDED."model",
                  "updatedAt" = NOW()
  `,
    listingId,
    vectorLiteral,
    model
  );
};

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  const { searchParams } = new URL(request.url);
  const cityParam = searchParams.get("city");
  const city = cityParam?.includes(",")
    ? cityParam
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : cityParam ?? undefined;
  const minPrice = parseNumber(searchParams.get("minPrice"));
  const maxPrice = parseNumber(searchParams.get("maxPrice"));
  const rooms = parseRooms(searchParams.get("rooms"));
  const keywords = parseList(searchParams.get("keywords"));
  const preferences = parseList(searchParams.get("preferences"));
  const query = searchParams.get("q") ?? undefined;
  const page = parseNumber(searchParams.get("page")) ?? 1;
  const limit = parseNumber(searchParams.get("limit")) ?? 12;
  const sort = parseSort(searchParams.get("sort"));
  const semanticParam = searchParams.get("semantic");
  const useSemanticSearch = semanticParam !== "0";
  const hasExplicitFilters =
    !!city ||
    minPrice !== undefined ||
    maxPrice !== undefined ||
    !!rooms?.length ||
    !!keywords?.length;
  const applySemanticFilter = useSemanticSearch && !hasExplicitFilters;

  const {
    listings,
    total,
    parsedFilters,
    facets,
    semanticFailed,
    semanticUsed,
    searchMode,
  } =
    await listListings({
      city,
      minPrice,
      maxPrice,
    rooms,
    keywords,
    preferences,
    query,
    page,
    limit,
    sort,
    userId: session?.user?.id,
    useSemanticSearch,
    applySemanticFilter,
  });

  const preferenceIntent = query
    ? /prefer[eê]nci|preferencial|de prefer[êe]ncia|ideal|seria bom|prioridade/i.test(
        query
      )
    : false;
  const semanticHint = query
    ? /(luz natural|luminos|ensolarad|arejad|moderno|contempor[âa]neo|cl[áa]ssico|acolhedor|confort[áa]vel|vista)/i.test(
        query
      )
    : false;
  const hasConcreteFromPrompt = Boolean(
    parsedFilters?.city ||
      parsedFilters?.rooms ||
      parsedFilters?.minPrice ||
      parsedFilters?.maxPrice ||
      parsedFilters?.baths ||
      parsedFilters?.minArea ||
      parsedFilters?.maxArea ||
      (parsedFilters?.propertyTypes?.length ?? 0) > 0 ||
      parsedFilters?.intent ||
      (parsedFilters?.keywords?.length && !preferenceIntent)
  );
  const hasSemanticFromPrompt = Boolean(
    parsedFilters?.ambience ||
      parsedFilters?.setting ||
      preferenceIntent ||
      semanticHint
  );
  const semanticDetected = semanticUsed || (searchMode !== "none");

  return Response.json({
    listings,
    total,
    parsedFilters,
    facets,
    semanticDetected,
    semanticFailed,
    searchMode,
    page,
    limit,
    hasMore: page * limit < total,
  });
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const payload = (await request.json()) as Partial<ListingPayload>;
  const errors = validateListingPayload(payload);
  if (errors.length) {
    return new Response(JSON.stringify({ error: "Invalid payload", errors }), {
      status: 400,
    });
  }
  const normalized = normalizeListingPayload(payload as ListingPayload);
  const { raw, text } = buildEmbeddingText(normalized);
  const fingerprint = buildListingFingerprint(normalized, raw, text);

  const existing = await prisma.listingFingerprint.findFirst({
    where: {
      contentHash: fingerprint.contentHash,
      imageHash: fingerprint.imageHash,
      listing: {
        status: "ACTIVE",
        advertiserId: normalized.advertiserId ?? null,
        organizationId: normalized.organizationId ?? null,
      },
    },
    include: { listing: true },
  });
  if (existing?.listing) {
    return Response.json({ listing: existing.listing, deduped: true });
  }

  const slug = normalized.slug
    ? normalized.slug
    : await buildUniqueSlug(normalized.title, async (candidate) => {
        const found = await prisma.listing.findFirst({ where: { slug: candidate } });
        return Boolean(found);
      });

  const provider = new LocalStubEmbeddingProvider();
  const embedding = await provider.embed(text);

  const listing = await prisma.listing.create({
    data: {
      ...normalized,
      slug,
      aiEmbeddingText: text,
    },
  });

  await prisma.listingFingerprint.upsert({
    where: { listingId: listing.id },
    create: {
      listingId: listing.id,
      contentHash: fingerprint.contentHash,
      imageHash: fingerprint.imageHash,
      canonicalJson: fingerprint.canonicalJson,
    },
    update: {
      contentHash: fingerprint.contentHash,
      imageHash: fingerprint.imageHash,
      canonicalJson: fingerprint.canonicalJson,
    },
  });

  await upsertListingEmbedding(listing.id, embedding, provider.model);

  logEvent({
    event: "listing_upsert",
    listingId: listing.id,
    contentHash: fingerprint.contentHash,
    embeddingModel: provider.model,
    latencyMs: Date.now() - startedAt,
  });

  return Response.json({ listing });
}
