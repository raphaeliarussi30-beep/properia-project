import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createAdvertiserListing,
  listAdvertiserListings,
} from "@/services/advertiserListingsService";
import { resolveConversationScope } from "@/services/conversationsService";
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

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const scope = await resolveConversationScope(session.user.id);
  let listings: Awaited<ReturnType<typeof prisma.listing.findMany>> = [];

  if (scope.kind === "independent") {
    listings = await listAdvertiserListings(session.user.id);
  } else if (scope.kind === "org-agent") {
    const leadListingIds = await prisma.conversation.findMany({
      where: {
        organizationId: scope.organizationId,
        assignedAgentId: scope.userId,
      },
      select: { listingId: true },
    });
    const ids = Array.from(new Set(leadListingIds.map((item) => item.listingId)));
    listings = await prisma.listing.findMany({
      where: {
        organizationId: scope.organizationId,
        OR: [
          { assignedAgentId: scope.userId },
          ...(ids.length ? [{ id: { in: ids } }] : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      include: {
        assignedAgent: { select: { id: true, name: true, email: true } },
      },
    });
  } else {
    listings = await prisma.listing.findMany({
      where: { organizationId: scope.organizationId },
      orderBy: { createdAt: "desc" },
      include: {
        assignedAgent: { select: { id: true, name: true, email: true } },
      },
    });
  }
  await logEvent({
    scope: "advertiser_listings_get",
    userId: session.user.id,
    count: listings.length,
  });
  return Response.json({ listings });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { stripeSubscriptionId: true, stripePriceId: true },
  });
  const hasPlan = Boolean(user?.stripeSubscriptionId || user?.stripePriceId);
  if (!hasPlan) {
    const listingCount = await prisma.listing.count({
      where: { advertiserId: session.user.id },
    });
    if (listingCount >= 3) {
      return new Response(
        JSON.stringify({
          error:
            "Limite de anuncios gratuito atingido. Faça upgrade do plano.",
          redirect: "/anunciante/planos",
        }),
        { status: 403 }
      );
    }
  }

  const membership = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
  });
  const scope = await resolveConversationScope(session.user.id);

  const body = (await request.json()) as Record<string, unknown>;
  const aiEmbeddingText =
    typeof body.aiEmbeddingText === "string" && body.aiEmbeddingText.trim()
      ? body.aiEmbeddingText.trim()
      : undefined;
  const listing = await createAdvertiserListing(session.user.id, {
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
    organizationId:
      scope.kind === "org-admin" || scope.kind === "org-agent"
        ? scope.organizationId
        : membership?.organizationId ?? null,
    assignedAgentId:
      scope.kind === "org-agent"
        ? scope.userId
        : body.assignedAgentId
          ? String(body.assignedAgentId)
          : null,
    aiEmbeddingText,
    embeddingTextOverride: aiEmbeddingText,
  });

  await prisma.listing.update({
    where: { id: listing.id },
    data: {
      enrichmentStatus: "PENDING",
      enrichmentUpdatedAt: new Date(),
      enrichmentError: null,
    },
  });
  await enqueueEnrichListing(listing.id);
  if (Number.isFinite(listing.latitude) && Number.isFinite(listing.longitude)) {
    await enqueueUpdateListingPoi(listing.id);
  }

  await logEvent({
    scope: "advertiser_listings_create",
    userId: session.user.id,
    listingId: listing.id,
    title: listing.title,
  });
  return Response.json({ listing });
}
