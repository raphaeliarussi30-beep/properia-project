import { prisma } from "@/lib/prisma";
import {
  buildListingEmbeddingText,
  generateEmbedding,
  upsertListingEmbedding,
} from "@/services/embeddingsService";
import { triggerPriceAlerts } from "@/services/priceAlertsService";

type ListingInput = {
  title: string;
  location: string;
  address: string;
  price: number;
  rooms: number;
  baths: number;
  area: number;
  offerType?: string;
  propertyType?: string | null;
  yearBuilt?: number | null;
  condoFee?: number | null;
  imi?: number | null;
  energy?: string | null;
  isPetFriendly?: boolean;
  description: string;
  aiEmbeddingText?: string | null;
  tags: string[];
  features: string[];
  images: string[];
  latitude: number;
  longitude: number;
  slug?: string | null;
  organizationId?: string | null;
  assignedAgentId?: string | null;
  embeddingTextOverride?: string;
};

const buildDetails = (rooms: number, baths: number, area: number) =>
  `${rooms} quartos • ${baths} wc • ${area} m2`;

export async function listAdvertiserListings(advertiserId: string) {
  return prisma.listing.findMany({
    where: { advertiserId },
    orderBy: { createdAt: "desc" },
    include: {
      assignedAgent: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function getAdvertiserListing(
  advertiserId: string,
  id: string
) {
  if (!id) return null;
  return prisma.listing.findFirst({
    where: { id, advertiserId },
    include: {
      assignedAgent: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function createAdvertiserListing(
  advertiserId: string,
  input: ListingInput
) {
  const { embeddingTextOverride, ...data } = input;
  const created = await prisma.listing.create({
    data: {
      ...data,
      details: buildDetails(data.rooms, data.baths, data.area),
      advertiserId,
      organizationId: data.organizationId ?? null,
      assignedAgentId: data.assignedAgentId ?? null,
      propertyType: data.propertyType ?? null,
      isPetFriendly: data.isPetFriendly ?? false,
      priceHistory: {
        create: [{ price: data.price }],
      },
    },
  });
  try {
    const text = embeddingTextOverride?.trim();
    if (text) {
      const embedding = await generateEmbedding(text);
      await upsertListingEmbedding(created.id, embedding);
    }
  } catch {
    // Ignore embedding failures for now.
  }
  return created;
}

export async function updateAdvertiserListing(
  advertiserId: string,
  id: string,
  input: ListingInput
) {
  const { embeddingTextOverride, ...data } = input;
  let priceChanged = false;
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.listing.findFirst({
      where: { id, advertiserId },
      select: {
        price: true,
        priceHistory: { select: { id: true }, take: 1 },
      },
    });
    if (!current) return null;

    const updated = await tx.listing.update({
      where: { id },
      data: {
        ...data,
        details: buildDetails(data.rooms, data.baths, data.area),
        advertiserId,
        propertyType: data.propertyType ?? null,
        isPetFriendly: data.isPetFriendly ?? false,
      },
    });

    if (current.price !== data.price) {
      priceChanged = true;
      if (!current.priceHistory.length) {
        await tx.listingPriceHistory.createMany({
          data: [
            { listingId: id, price: current.price },
            { listingId: id, price: data.price },
          ],
        });
      } else {
        await tx.listingPriceHistory.create({
          data: { listingId: id, price: data.price },
        });
      }
    }

    try {
      const text = embeddingTextOverride?.trim();
      if (text) {
        const embedding = await generateEmbedding(text);
        await upsertListingEmbedding(updated.id, embedding);
      }
    } catch {
      // Ignore embedding failures for now.
    }

    return updated;
  });
  if (result && priceChanged) {
    console.info("[price-alerts] price changed, triggering", {
      listingId: id,
      newPrice: input.price,
    });
    triggerPriceAlerts(id, input.price).catch((error) => {
      console.error("[price-alerts] trigger failed", error);
    });
  }
  return result;
}

export async function deleteAdvertiserListing(
  advertiserId: string,
  id: string
) {
  const existing = await prisma.listing.findFirst({
    where: { id, advertiserId },
  });
  if (!existing) return null;
  return prisma.listing.delete({ where: { id } });
}

export async function updateAdvertiserListingStatus(
  advertiserId: string,
  id: string,
  status: string
) {
  const existing = await prisma.listing.findFirst({
    where: { id, advertiserId },
    select: { id: true },
  });
  if (!existing) return null;
  return prisma.listing.update({
    where: { id },
    data: { status },
  });
}
