import { getListingById, getListingBySlug } from "@/services/listingsService";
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

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_: Request, { params }: Params) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;
  if (!id) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }
  const listing =
    (await getListingById(id)) ?? (await getListingBySlug(id));
  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }
  return Response.json({ listing });
}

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

export async function PUT(request: Request, { params }: Params) {
  const startedAt = Date.now();
  const resolvedParams = await params;
  const id = resolvedParams?.id;
  if (!id) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }
  const existing = await prisma.listing.findUnique({ where: { id } });
  if (!existing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  const payload = (await request.json()) as Partial<ListingPayload>;
  const merged: ListingPayload = {
    slug: payload.slug ?? existing.slug,
    advertiserId: payload.advertiserId ?? existing.advertiserId,
    organizationId: payload.organizationId ?? existing.organizationId,
    title: payload.title ?? existing.title,
    location: payload.location ?? existing.location,
    address: payload.address ?? existing.address,
    price: payload.price ?? existing.price,
    details: payload.details ?? existing.details,
    description: payload.description ?? existing.description,
    rooms: payload.rooms ?? existing.rooms,
    baths: payload.baths ?? existing.baths,
    area: payload.area ?? existing.area,
    yearBuilt: payload.yearBuilt ?? existing.yearBuilt,
    floor: payload.floor ?? existing.floor,
    condoFee: payload.condoFee ?? existing.condoFee,
    imi: payload.imi ?? existing.imi,
    energy: payload.energy ?? existing.energy,
    tags: payload.tags ?? existing.tags,
    features: payload.features ?? existing.features,
    images: payload.images ?? existing.images,
    latitude: payload.latitude ?? existing.latitude,
    longitude: payload.longitude ?? existing.longitude,
    status: payload.status ?? existing.status,
    offerType: payload.offerType ?? existing.offerType,
    propertyType: payload.propertyType ?? existing.propertyType,
    assignedAgentId: payload.assignedAgentId ?? existing.assignedAgentId,
    featured: payload.featured ?? existing.featured,
    isPetFriendly: payload.isPetFriendly ?? existing.isPetFriendly,
  };

  const normalized = normalizeListingPayload(merged);
  const { raw, text } = buildEmbeddingText(normalized);
  const fingerprint = buildListingFingerprint(normalized, raw, text);

  const duplicate = await prisma.listingFingerprint.findFirst({
    where: {
      contentHash: fingerprint.contentHash,
      imageHash: fingerprint.imageHash,
      listing: {
        id: { not: id },
        status: "ACTIVE",
        advertiserId: normalized.advertiserId ?? null,
        organizationId: normalized.organizationId ?? null,
      },
    },
    include: { listing: true },
  });
  if (duplicate?.listing) {
    return new Response(
      JSON.stringify({ error: "Duplicate listing", listingId: duplicate.listing.id }),
      { status: 409 }
    );
  }

  const slug = normalized.slug
    ? normalized.slug
    : await buildUniqueSlug(normalized.title, async (candidate) => {
        const found = await prisma.listing.findFirst({
          where: { slug: candidate, id: { not: id } },
        });
        return Boolean(found);
      });

  const provider = new LocalStubEmbeddingProvider();
  const embedding = await provider.embed(text);

  const updated = await prisma.listing.update({
    where: { id },
    data: {
      ...normalized,
      slug,
      aiEmbeddingText: text,
    },
  });

  await prisma.listingFingerprint.upsert({
    where: { listingId: id },
    create: {
      listingId: id,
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

  await upsertListingEmbedding(id, embedding, provider.model);

  logEvent({
    event: "listing_upsert",
    listingId: id,
    contentHash: fingerprint.contentHash,
    embeddingModel: provider.model,
    latencyMs: Date.now() - startedAt,
  });

  return Response.json({ listing: updated });
}
