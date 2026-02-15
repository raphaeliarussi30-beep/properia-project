import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

type TaskItem = {
  id: string;
  title: string;
  images: string[];
  pendingLeads: number;
  followUps: number;
  pendingVisits: number;
  suggestions: string[];
};

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const url = new URL(request.url);
  const periodRaw = url.searchParams.get("period");
  const periodDays = periodRaw ? Math.max(1, Number(periodRaw)) : 30;
  const period = Number.isFinite(periodDays) ? periodDays : 30;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - period);

  const scope = await resolveConversationScope(session.user.id);
  const listingWhere =
    scope.kind === "independent"
      ? { advertiserId: session.user.id }
      : { organizationId: scope.organizationId };

  const listings = await prisma.listing.findMany({
    where: listingWhere,
    select: { id: true, title: true, images: true },
    orderBy: { createdAt: "desc" },
  });

  if (!listings.length) {
    return Response.json({
      totals: { pendingLeads: 0, followUps: 0, pendingVisits: 0, period },
      tasks: [],
    });
  }

  const listingIds = listings.map((listing) => listing.id);
  const [conversations, visits] = await Promise.all([
    prisma.conversation.findMany({
      where: {
        listingId: { in: listingIds },
        lastClientMessageAt: { not: null },
        status: { notIn: ["WON", "LOST", "ARCHIVED"] },
        OR: [
          { createdAt: { gte: cutoff } },
          { lastClientMessageAt: { gte: cutoff } },
          { lastAdvertiserMessageAt: { gte: cutoff } },
          { nextFollowUpAt: { gte: cutoff } },
        ],
      },
      select: {
        listingId: true,
        lastClientMessageAt: true,
        lastAdvertiserMessageAt: true,
        nextFollowUpAt: true,
      },
    }),
    prisma.visit.findMany({
      where: { listingId: { in: listingIds }, createdAt: { gte: cutoff } },
      select: { listingId: true, status: true, scheduledAt: true },
    }),
  ]);

  const now = new Date();
  const perListing = new Map<string, TaskItem>();
  listings.forEach((listing) => {
    perListing.set(listing.id, {
      id: listing.id,
      title: listing.title,
      images: listing.images ?? [],
      pendingLeads: 0,
      followUps: 0,
      pendingVisits: 0,
      suggestions: [],
    });
  });

  conversations.forEach((lead) => {
    const entry = perListing.get(lead.listingId);
    if (!entry) return;
    if (lead.lastClientMessageAt) {
      if (
        !lead.lastAdvertiserMessageAt ||
        lead.lastAdvertiserMessageAt < lead.lastClientMessageAt
      ) {
        entry.pendingLeads += 1;
      }
    }
    if (lead.nextFollowUpAt && lead.nextFollowUpAt <= now) {
      entry.followUps += 1;
    }
  });

  visits.forEach((visit) => {
    const entry = perListing.get(visit.listingId);
    if (!entry) return;
    if (visit.status === "REQUESTED") {
      entry.pendingVisits += 1;
    }
  });

  const tasks = Array.from(perListing.values())
    .map((entry) => {
      const suggestions: string[] = [];
      if (entry.pendingLeads) {
        suggestions.push(`Responder ${entry.pendingLeads} lead(s).`);
      }
      if (entry.followUps) {
        suggestions.push(`Fazer follow-up em ${entry.followUps} lead(s).`);
      }
      if (entry.pendingVisits) {
        suggestions.push(`Confirmar ${entry.pendingVisits} visita(s).`);
      }
      return { ...entry, suggestions };
    })
    .filter(
      (entry) => entry.pendingLeads || entry.followUps || entry.pendingVisits
    )
    .sort((a, b) => {
      const aScore = a.pendingLeads * 3 + a.followUps * 2 + a.pendingVisits * 2;
      const bScore = b.pendingLeads * 3 + b.followUps * 2 + b.pendingVisits * 2;
      if (bScore !== aScore) return bScore - aScore;
      if (b.pendingLeads !== a.pendingLeads) return b.pendingLeads - a.pendingLeads;
      if (b.followUps !== a.followUps) return b.followUps - a.followUps;
      return b.pendingVisits - a.pendingVisits;
    });

  const totals = tasks.reduce(
    (acc, item) => {
      acc.pendingLeads += item.pendingLeads;
      acc.followUps += item.followUps;
      acc.pendingVisits += item.pendingVisits;
      return acc;
    },
    { pendingLeads: 0, followUps: 0, pendingVisits: 0, period }
  );

  return Response.json({ totals, tasks });
}
