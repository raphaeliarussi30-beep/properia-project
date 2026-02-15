import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

function formatCtr(views: number, leads: number) {
  if (!views) return "0%";
  return `${((leads / views) * 100).toFixed(1)}%`;
}

function formatConversion(visits: number, leads: number) {
  if (!leads) return "0%";
  return `${((visits / leads) * 100).toFixed(1)}%`;
}

function suggestionForListing(views: number, leads: number, ctr: number) {
  if (views < 50) {
    return "Promova o anuncio com destaque para gerar mais visitas.";
  }
  if (leads === 0) {
    return "Otimize o CTA e inclua detalhes sobre a vizinhanca.";
  }
  if (ctr < 1.5) {
    return "Atualize fotos e o titulo para aumentar o interesse.";
  }
  if (ctr < 3) {
    return "Adicione beneficios claros no primeiro paragrafo.";
  }
  return "Boa performance. Mantenha o anuncio atualizado.";
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const scope = await resolveConversationScope(session.user.id);
  const conversationWhere =
    scope.kind === "independent"
      ? { advertiserId: session.user.id, organizationId: null }
      : scope.kind === "org-agent"
        ? { organizationId: scope.organizationId, assignedAgentId: scope.userId }
        : { organizationId: scope.organizationId };

  const listingWhere =
    scope.kind === "independent"
      ? { advertiserId: session.user.id }
      : { organizationId: scope.organizationId };

  const conversationWithClientWhere = {
    ...conversationWhere,
    lastClientMessageAt: { not: null },
  };

  const conversations = await prisma.conversation.findMany({
    where: conversationWithClientWhere,
    select: {
      id: true,
      lastClientMessageAt: true,
      lastAdvertiserMessageAt: true,
      nextFollowUpAt: true,
      status: true,
      listingId: true,
    },
  });

  const listingIdsForAgent =
    scope.kind === "org-agent"
      ? Array.from(new Set(conversations.map((item) => item.listingId)))
      : [];

  const listings = await prisma.listing.findMany({
    where:
      scope.kind === "org-agent"
        ? { id: { in: listingIdsForAgent } }
        : listingWhere,
    select: { id: true, title: true, viewCount: true },
    orderBy: { viewCount: "desc" },
  });

  const listingIds = listings.map((listing) => listing.id);
  const [listingStats, visitStats] = await Promise.all([
    prisma.conversation.groupBy({
      by: ["listingId"],
      where: {
        ...conversationWithClientWhere,
        listingId: listingIds.length ? { in: listingIds } : undefined,
      },
      _count: { listingId: true },
    }),
    prisma.visit.groupBy({
      by: ["listingId"],
      where: listingIds.length ? { listingId: { in: listingIds } } : undefined,
      _count: { listingId: true },
    }),
  ]);

  const leadsMap = new Map(
    listingStats.map((item) => [item.listingId, item._count.listingId])
  );
  const visitsMap = new Map(
    visitStats.map((item) => [item.listingId, item._count.listingId])
  );

  const listingPerformance = listings.map((listing) => {
    const leads = leadsMap.get(listing.id) ?? 0;
    const visits = visitsMap.get(listing.id) ?? 0;
    const views = listing.viewCount ?? 0;
    const ctrValue = views ? (leads / views) * 100 : 0;
    return {
      id: listing.id,
      title: listing.title,
      views,
      visits,
      leads,
      ctr: formatCtr(views, leads),
      conversion: formatConversion(visits, leads),
      suggestion: suggestionForListing(views, leads, ctrValue),
    };
  }).sort((a, b) => {
    const aConv = a.leads ? a.visits / a.leads : 0;
    const bConv = b.leads ? b.visits / b.leads : 0;
    if (bConv !== aConv) return bConv - aConv;
    if (b.leads !== a.leads) return b.leads - a.leads;
    return b.visits - a.visits;
  });

  const now = new Date();
  const windowStart = new Date(now);
  windowStart.setDate(windowStart.getDate() - 29);
  windowStart.setHours(0, 0, 0, 0);

  const unanswered = conversations.filter((lead) => {
    if (!lead.lastClientMessageAt) return false;
    if (!lead.lastAdvertiserMessageAt) return true;
    return lead.lastAdvertiserMessageAt < lead.lastClientMessageAt;
  });
  const followUps = conversations.filter(
    (lead) => lead.nextFollowUpAt && lead.nextFollowUpAt <= new Date()
  );
  const coldLeads = conversations.filter((lead) => lead.status === "COLD");

  const conversationsWithClient = conversations.filter(
    (lead) =>
      lead.lastClientMessageAt &&
      lead.lastClientMessageAt >= windowStart
  );
  const responded = conversationsWithClient.filter(
    (lead) =>
      lead.lastAdvertiserMessageAt &&
      lead.lastAdvertiserMessageAt >= lead.lastClientMessageAt!
  );
  const responseRate = conversationsWithClient.length
    ? Math.round((responded.length / conversationsWithClient.length) * 100)
    : 0;
  const responseTimes = responded
    .map((lead) => {
      const clientAt = lead.lastClientMessageAt?.getTime();
      const advertiserAt = lead.lastAdvertiserMessageAt?.getTime();
      if (!clientAt || !advertiserAt) return null;
      return Math.max(0, advertiserAt - clientAt) / 60000;
    })
    .filter((value): value is number => value !== null);
  const avgResponseMinutes = responseTimes.length
    ? Math.round(responseTimes.reduce((sum, value) => sum + value, 0) / responseTimes.length)
    : 0;

  const improvements = [
    unanswered.length
      ? "Responda leads pendentes para subir a taxa de conversao."
      : null,
    followUps.length
      ? "Agende follow-ups para leads com interesse recente."
      : null,
    coldLeads.length
      ? "Reative leads frios com um novo angulo de apresentacao."
      : null,
    "Atualize fotos e descricoes a cada 30 dias para manter relevancia.",
  ].filter(Boolean) as string[];

  return Response.json({
    listingPerformance,
    improvements,
    responseRate,
    avgResponseMinutes,
  });
}
