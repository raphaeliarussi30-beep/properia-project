import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import {
  deleteAdvertiserListing,
  getAdvertiserListing,
  updateAdvertiserListing,
} from "@/services/advertiserListingsService";
import { resolveConversationScope } from "@/services/conversationsService";
import { prisma } from "@/lib/prisma";
import { enqueueEnrichListing } from "@/lib/queue/enrichListingQueue";
import { enqueueUpdateListingPoi } from "@/lib/queue/updateListingPoiQueue";

function parseNumber(value: unknown, fallback = 0) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "number") return Number.isNaN(value) ? fallback : value;
  const raw = String(value).trim();
  if (!raw) return fallback;
  const cleaned = raw.replace(/[^\d.,-]/g, "");
  const hasDot = cleaned.includes(".");
  const hasComma = cleaned.includes(",");
  let normalized = cleaned;
  if (hasDot && hasComma) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (hasDot && !hasComma) {
    normalized = cleaned.replace(/\./g, "");
  } else if (hasComma && !hasDot) {
    normalized = cleaned.replace(/,/g, ".");
  }
  const num = Number(normalized);
  return Number.isNaN(num) ? fallback : num;
}

async function logEvent(event: Record<string, unknown>) {
  console.info("[log]", event);
  const endpoint = process.env.LOGSTASH_URL;
  if (!endpoint) return;
  try {
    await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    });
  } catch {
    // ignore logging failures
  }
}

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const { id } = await params;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const listing = await getAdvertiserListing(session.user.id, id);
  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  await logEvent({
    scope: "advertiser_listing_get",
    userId: session.user.id,
    listingId: id,
  });
  return Response.json({ listing });
}

export async function PATCH(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const { id } = await params;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const current = await prisma.listing.findFirst({
    where: { id, advertiserId: session.user.id },
    select: { images: true, latitude: true, longitude: true },
  });

  const body = (await request.json()) as Record<string, unknown>;
  const aiEmbeddingText =
    typeof body.aiEmbeddingText === "string" && body.aiEmbeddingText.trim()
      ? body.aiEmbeddingText.trim()
      : undefined;
  const listing = await updateAdvertiserListing(session.user.id, id, {
    title: String(body.title ?? ""),
    location: String(body.location ?? ""),
    address: String(body.address ?? ""),
    price: parseNumber(body.price),
    rooms: parseNumber(body.rooms),
    baths: parseNumber(body.baths),
    area: parseNumber(body.area),
    offerType: body.offerType ? String(body.offerType) : undefined,
    propertyType: body.propertyType ? String(body.propertyType) : null,
    isPetFriendly: body.isPetFriendly === true || body.isPetFriendly === "true",
    yearBuilt: body.yearBuilt ? parseNumber(body.yearBuilt) : null,
    condoFee: body.condoFee ? parseNumber(body.condoFee) : null,
    imi: body.imi ? parseNumber(body.imi) : null,
    energy: body.energy ? String(body.energy) : null,
    description: String(body.description ?? ""),
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : [],
    features: Array.isArray(body.features) ? (body.features as string[]) : [],
    images: Array.isArray(body.images) ? (body.images as string[]) : [],
    latitude: parseNumber(body.latitude),
    longitude: parseNumber(body.longitude),
    slug: body.slug ? String(body.slug) : null,
    aiEmbeddingText,
    embeddingTextOverride: aiEmbeddingText,
  });

  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  const images = Array.isArray(body.images) ? (body.images as string[]) : [];
  const latitude = parseNumber(body.latitude);
  const longitude = parseNumber(body.longitude);
  const imagesChanged =
    current && JSON.stringify(current.images ?? []) !== JSON.stringify(images);
  const coordsChanged =
    current &&
    (Number(current.latitude) !== latitude ||
      Number(current.longitude) !== longitude);
  if (imagesChanged || coordsChanged) {
    await prisma.listing.update({
      where: { id },
      data: {
        enrichmentStatus: "PENDING",
        enrichmentUpdatedAt: new Date(),
        enrichmentError: null,
      },
    });
    await enqueueEnrichListing(id);
  }
  if (coordsChanged && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    await enqueueUpdateListingPoi(id);
  }

  await logEvent({
    scope: "advertiser_listing_update",
    userId: session.user.id,
    listingId: id,
  });
  return Response.json({ listing });
}

export async function DELETE(_: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const { id } = await params;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const scope = await resolveConversationScope(session.user.id);
  let listing = null as Awaited<ReturnType<typeof prisma.listing.delete>> | null;

  if (scope.kind === "independent") {
    listing = await deleteAdvertiserListing(session.user.id, id);
  } else if (scope.kind === "org-admin") {
    const existing = await prisma.listing.findFirst({
      where: { id, organizationId: scope.organizationId },
      select: { id: true },
    });
    if (existing) {
      listing = await prisma.listing.delete({ where: { id } });
    }
  } else {
    const existing = await prisma.listing.findFirst({
      where: {
        id,
        organizationId: scope.organizationId,
        assignedAgentId: scope.userId,
      },
      select: { id: true },
    });
    if (existing) {
      listing = await prisma.listing.delete({ where: { id } });
    }
  }
  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  await logEvent({
    scope: "advertiser_listing_delete",
    userId: session.user.id,
    listingId: id,
  });
  return Response.json({ ok: true });
}
