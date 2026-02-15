import { prisma } from "@/lib/prisma";

type VisitCreateInput = {
  listingId: string;
  scheduledAt: Date;
  notes?: string | null;
};

type VisitUpdateInput = {
  status?: string;
  scheduledAt?: Date;
  notes?: string | null;
};

export async function listClientVisits(clientId: string) {
  return prisma.visit.findMany({
    where: { clientId },
    orderBy: { scheduledAt: "desc" },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          location: true,
          address: true,
        },
      },
      advertiser: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
  });
}

export async function listAdvertiserVisits(advertiserId: string) {
  return prisma.visit.findMany({
    where: { advertiserId },
    orderBy: { scheduledAt: "desc" },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          location: true,
          address: true,
        },
      },
      client: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
  });
}

export async function createClientVisit(
  clientId: string,
  input: VisitCreateInput
) {
  const listing = await prisma.listing.findUnique({
    where: { id: input.listingId },
    select: { advertiserId: true },
  });

  if (!listing?.advertiserId) {
    return null;
  }

  return prisma.visit.create({
    data: {
      listingId: input.listingId,
      clientId,
      advertiserId: listing.advertiserId,
      scheduledAt: input.scheduledAt,
      notes: input.notes ?? null,
    },
  });
}

export async function updateAdvertiserVisit(
  advertiserId: string,
  visitId: string,
  input: VisitUpdateInput
) {
  const existing = await prisma.visit.findFirst({
    where: { id: visitId, advertiserId },
  });

  if (!existing) return null;

  return prisma.visit.update({
    where: { id: visitId },
    data: {
      status: input.status ?? existing.status,
      scheduledAt: input.scheduledAt ?? existing.scheduledAt,
      notes: input.notes ?? existing.notes,
    },
  });
}
