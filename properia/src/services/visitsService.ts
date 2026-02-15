import { prisma } from "@/lib/prisma";

type AdvertiserVisitCreateInput = {
  listingId: string;
  clientEmail: string;
  scheduledAt: Date;
  notes?: string | null;
};

type ClientVisitCreateInput = {
  listingId: string;
  scheduledAt: Date;
  notes?: string | null;
};

export async function listClientVisits(clientId: string) {
  return prisma.visit.findMany({
    where: { clientId },
    orderBy: { scheduledAt: "asc" },
    include: {
      listing: {
        select: { id: true, title: true, location: true, address: true, images: true },
      },
      advertiser: {
        select: { id: true, name: true, email: true, image: true },
      },
    },
  });
}

export async function createClientVisit(
  clientId: string,
  input: ClientVisitCreateInput
) {
  const listing = await prisma.listing.findUnique({
    where: { id: input.listingId },
    select: { advertiserId: true },
  });

  if (!listing?.advertiserId) return null;

  return prisma.visit.create({
    data: {
      listingId: input.listingId,
      clientId,
      advertiserId: listing.advertiserId,
      scheduledAt: input.scheduledAt,
      notes: input.notes ?? null,
    },
    include: {
      listing: {
        select: { id: true, title: true, location: true, address: true },
      },
      advertiser: {
        select: { id: true, name: true, email: true, image: true },
      },
    },
  });
}

export async function cancelClientVisit(clientId: string, visitId: string) {
  const existing = await prisma.visit.findFirst({
    where: { id: visitId, clientId },
  });
  if (!existing) return null;
  return prisma.visit.update({
    where: { id: visitId },
    data: { status: "CANCELLED" },
  });
}

export async function listAdvertiserVisits(advertiserId: string) {
  return prisma.visit.findMany({
    where: { advertiserId },
    orderBy: { scheduledAt: "asc" },
    include: {
      listing: {
        select: { id: true, title: true, location: true, address: true },
      },
      client: {
        select: { id: true, name: true, email: true, image: true },
      },
    },
  });
}

export async function createAdvertiserVisit(
  advertiserId: string,
  input: AdvertiserVisitCreateInput
) {
  const listing = await prisma.listing.findFirst({
    where: { id: input.listingId, advertiserId },
    select: { id: true },
  });

  if (!listing) return null;

  const client = await prisma.user.findUnique({
    where: { email: input.clientEmail },
    select: { id: true, name: true, email: true, image: true },
  });

  if (!client) return null;

  return prisma.visit.create({
    data: {
      listingId: listing.id,
      clientId: client.id,
      advertiserId,
      scheduledAt: input.scheduledAt,
      notes: input.notes ?? null,
    },
    include: {
      listing: {
        select: { id: true, title: true, location: true, address: true },
      },
      client: {
        select: { id: true, name: true, email: true, image: true },
      },
    },
  });
}

export async function updateAdvertiserVisitStatus(
  advertiserId: string,
  visitId: string,
  status: string
) {
  const existing = await prisma.visit.findFirst({
    where: { id: visitId, advertiserId },
  });
  if (!existing) return null;
  return prisma.visit.update({
    where: { id: visitId },
    data: { status },
  });
}
