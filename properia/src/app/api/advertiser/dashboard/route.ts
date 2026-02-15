import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

type WeeklyPoint = { label: string; value: number };

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDaysUtc(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function formatDelta(current: number, previous: number) {
  if (!previous) return "+0%";
  const diff = ((current - previous) / previous) * 100;
  const sign = diff >= 0 ? "+" : "";
  return `${sign}${diff.toFixed(1)}%`;
}

function buildWeeklyLeads(points: Array<{ createdAt: Date }>): WeeklyPoint[] {
  const labels = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];
  const today = startOfDay(new Date());
  const start = addDays(today, -6);
  const counts = Array.from({ length: 7 }, () => 0);

  points.forEach((item) => {
    const day = startOfDay(item.createdAt);
    if (day < start || day > today) return;
    const diff = Math.round((day.getTime() - start.getTime()) / 86400000);
    if (diff >= 0 && diff < 7) counts[diff] += 1;
  });

  return counts.map((value, index) => ({
    label: labels[addDays(start, index).getDay()],
    value,
  }));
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

  const visitWhere =
    scope.kind === "independent"
      ? { advertiserId: session.user.id }
      : {
          listing: {
            organizationId: scope.organizationId,
          },
        };

  const now = new Date();
  const weekStart = addDays(startOfDay(now), -6);
  const prevWeekStart = addDays(weekStart, -7);
  const monthStart = startOfMonth(now);
  const nextMonthStart = addMonths(monthStart, 1);
  const prevMonthStart = addMonths(monthStart, -1);

  const conversationWithClientWhere = {
    ...conversationWhere,
    lastClientMessageAt: { not: null },
  };

  const [conversationStats, recentLeads, prevWeekLeads, visits] =
    await Promise.all([
      prisma.conversation.findMany({
        where: conversationWithClientWhere,
        select: {
          id: true,
          status: true,
          createdAt: true,
          lastClientMessageAt: true,
          lastAdvertiserMessageAt: true,
          nextFollowUpAt: true,
          aiLeadScore: true,
          listing: { select: { id: true, title: true } },
          client: { select: { name: true } },
        },
      }),
      prisma.conversation.findMany({
        where: { ...conversationWithClientWhere, createdAt: { gte: weekStart } },
        select: { createdAt: true },
      }),
      prisma.conversation.findMany({
        where: {
          ...conversationWithClientWhere,
          createdAt: { gte: prevWeekStart, lt: weekStart },
        },
        select: { id: true },
      }),
      prisma.visit.findMany({
        where: visitWhere,
        select: { id: true, scheduledAt: true, status: true },
      }),
    ]);

  const listingIdsForAgent =
    scope.kind === "org-agent"
      ? Array.from(new Set(conversationStats.map((lead) => lead.listing.id)))
      : [];

  const listings = await prisma.listing.findMany({
    where:
      scope.kind === "org-agent"
        ? { id: { in: listingIdsForAgent } }
        : listingWhere,
    select: { id: true, status: true, title: true },
  });

  const activeListings = listings.filter((item) => item.status === "ACTIVE").length;
  const pendingListings = listings.filter((item) => item.status !== "ACTIVE").length;

  const leadCount = conversationStats.length;
  const newLeads = conversationStats.filter((lead) => lead.status === "NEW").length;
  const activeLeads = conversationStats.filter((lead) => lead.status === "ACTIVE").length;
  const coldLeads = conversationStats.filter((lead) => lead.status === "COLD").length;
  const followUps = conversationStats.filter(
    (lead) => lead.nextFollowUpAt && lead.nextFollowUpAt <= now
  );
  const unanswered = conversationStats.filter((lead) => {
    if (!lead.lastClientMessageAt) return false;
    if (!lead.lastAdvertiserMessageAt) return true;
    return lead.lastAdvertiserMessageAt < lead.lastClientMessageAt;
  });

  const averageLeadScore = conversationStats
    .map((lead) => lead.aiLeadScore)
    .filter((score): score is number => typeof score === "number");
  const leadScore =
    averageLeadScore.length > 0
      ? Math.round(
          averageLeadScore.reduce((sum, score) => sum + score, 0) / averageLeadScore.length
        )
      : 0;

  const weeklyLeads = buildWeeklyLeads(recentLeads);
  const leadsDelta = formatDelta(recentLeads.length, prevWeekLeads.length);

  const leadsThisMonth = conversationStats.filter(
    (lead) => lead.createdAt >= monthStart && lead.createdAt < nextMonthStart
  ).length;
  const newLeadsThisMonth = conversationStats.filter(
    (lead) =>
      lead.status === "NEW" &&
      lead.createdAt >= monthStart &&
      lead.createdAt < nextMonthStart
  ).length;
  const newLeadsPrevMonth = conversationStats.filter(
    (lead) =>
      lead.status === "NEW" &&
      lead.createdAt >= prevMonthStart &&
      lead.createdAt < monthStart
  ).length;
  const activeLeadsThisMonth = conversationStats.filter(
    (lead) =>
      lead.status === "ACTIVE" &&
      lead.createdAt >= monthStart &&
      lead.createdAt < nextMonthStart
  ).length;
  const activeLeadsPrevMonth = conversationStats.filter(
    (lead) =>
      lead.status === "ACTIVE" &&
      lead.createdAt >= prevMonthStart &&
      lead.createdAt < monthStart
  ).length;
  const leadsPrevMonth = conversationStats.filter(
    (lead) => lead.createdAt >= prevMonthStart && lead.createdAt < monthStart
  ).length;

  const todayStart = startOfUtcDay(now);
  const todayEnd = addDaysUtc(todayStart, 1);

  const upcomingWindowStart = todayStart;
  const upcomingWindowEnd = addDaysUtc(upcomingWindowStart, 7);
  const upcomingNext7 = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= upcomingWindowStart &&
      visit.scheduledAt < upcomingWindowEnd
  );
  const todayVisits = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= todayStart &&
      visit.scheduledAt < todayEnd
  );
  const weekVisits = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= weekStart &&
      visit.scheduledAt < addDays(weekStart, 7)
  );
  const prevWeekVisits = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= prevWeekStart &&
      visit.scheduledAt < weekStart
  );
  const monthVisits = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= monthStart &&
      visit.scheduledAt < nextMonthStart
  );
  const prevMonthVisits = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= prevMonthStart &&
      visit.scheduledAt < monthStart
  );

  const listingLeadCounts = await prisma.conversation.groupBy({
    by: ["listingId"],
    where: conversationWithClientWhere,
    _count: { listingId: true },
    orderBy: { _count: { listingId: "desc" } },
    take: 4,
  });

  const listingIds = listingLeadCounts.map((item) => item.listingId);
  const topListingDetails = listingIds.length
    ? await prisma.listing.findMany({
        where: { id: { in: listingIds } },
        select: { id: true, title: true },
      })
    : [];
  const topListingMap = new Map(topListingDetails.map((item) => [item.id, item.title]));
  const topListings = listingLeadCounts.map((item) => ({
    id: item.listingId,
    title: topListingMap.get(item.listingId) ?? "Imóvel",
    leads: item._count.listingId,
  }));

  const tasks = [
    ...unanswered.slice(0, 2).map((lead) => ({
      id: lead.id,
      label: `Responder ${lead.client?.name ?? "cliente"} • ${lead.listing?.title ?? "Lead"}`,
      cta: "Ver lead",
      href: `/leads`,
    })),
    ...followUps.slice(0, 1).map((lead) => ({
      id: lead.id,
      label: `Follow-up pendente • ${lead.listing?.title ?? "Lead"}`,
      cta: "Agendar",
      href: "/anunciante/calendario",
    })),
  ];

  const conversionValue =
    leadsThisMonth > 0 ? (monthVisits.length / leadsThisMonth) * 100 : 0;
  const prevConversionValue =
    leadsPrevMonth > 0 ? (prevMonthVisits.length / leadsPrevMonth) * 100 : 0;
  const conversion = `${conversionValue.toFixed(1)}%`;
  const conversionDelta = formatDelta(conversionValue, prevConversionValue);

  return Response.json({
    kpis: [
      {
        label: "Leads ativos",
        value: String(activeLeadsThisMonth),
        delta: formatDelta(activeLeadsThisMonth, activeLeadsPrevMonth),
      },
      {
        label: "Novos leads",
        value: String(newLeadsThisMonth),
        delta: formatDelta(newLeadsThisMonth, newLeadsPrevMonth),
      },
      {
        label: "Visitas na semana",
        value: String(weekVisits.length),
        delta: formatDelta(weekVisits.length, prevWeekVisits.length),
      },
      { label: "Conversao", value: conversion, delta: conversionDelta },
    ],
    weeklyLeads,
    topListings,
    tasks,
    portfolio: {
      active: activeListings,
      pending: pendingListings,
      leadScore,
      followUps: followUps.length,
      unanswered: unanswered.length,
      visitsToday: todayVisits.length,
      visitsUpcoming: upcomingNext7.length,
      leadsTotal: leadCount,
      leadsMonth: leadsThisMonth,
      leadsPrevMonth,
      leadsCold: coldLeads,
    },
  });
}
