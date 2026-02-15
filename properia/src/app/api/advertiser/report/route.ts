import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

export const runtime = "nodejs";
type ReportData = {
  generatedAt: Date;
  period: "week" | "month";
  periodLabel: string;
  orgName: string;
  logoUrl?: string | null;
  summary: {
    activeListings: number;
    pendingListings: number;
    leadsTotal: number;
    unanswered: number;
    followUps: number;
    visitsToday: number;
    visitsNext7: number;
    leadScore: number;
    leadsCold: number;
  };
  topListings: Array<{ title: string; leads: number }>;
  chart: {
    labels: string[];
    leads: number[];
    visits: number[];
  };
};

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDaysUtc(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function buildBuckets(
  start: Date,
  days: number,
  entries: Array<{ date: Date }>,
  bucketSize: number
) {
  const buckets = Math.ceil(days / bucketSize);
  const counts = Array.from({ length: buckets }, () => 0);
  entries.forEach((entry) => {
    const dayIndex = Math.floor((entry.date.getTime() - start.getTime()) / 86400000);
    if (dayIndex < 0 || dayIndex >= days) return;
    const bucketIndex = Math.floor(dayIndex / bucketSize);
    counts[bucketIndex] += 1;
  });
  return counts;
}

async function buildReport(
  userId: string,
  period: "week" | "month"
): Promise<ReportData> {
  const scope = await resolveConversationScope(userId);
  const conversationWhere =
    scope.kind === "independent"
      ? { advertiserId: userId, organizationId: null }
      : scope.kind === "org-agent"
        ? { organizationId: scope.organizationId, assignedAgentId: scope.userId }
        : { organizationId: scope.organizationId };

  const listingWhere =
    scope.kind === "independent"
      ? { advertiserId: userId }
      : { organizationId: scope.organizationId };

  const visitWhere =
    scope.kind === "independent"
      ? { advertiserId: userId }
      : {
          listing: {
            organizationId: scope.organizationId,
          },
        };

  const now = new Date();
  const todayStart = startOfUtcDay(now);
  const todayEnd = addDaysUtc(todayStart, 1);
  const next7End = addDaysUtc(todayStart, 7);
  const rangeDays = period === "month" ? 30 : 7;
  const rangeStart = addDaysUtc(todayStart, -(rangeDays - 1));
  const rangeEnd = todayEnd;

  const [listings, conversations, visits, topListingLeads, org, user] =
    await Promise.all([
    prisma.listing.findMany({
      where: listingWhere,
      select: { id: true, status: true, title: true },
    }),
    prisma.conversation.findMany({
      where: {
        ...conversationWhere,
        lastClientMessageAt: { not: null },
        OR: [
          { createdAt: { gte: rangeStart } },
          { lastClientMessageAt: { gte: rangeStart } },
          { lastAdvertiserMessageAt: { gte: rangeStart } },
          { nextFollowUpAt: { gte: rangeStart } },
        ],
      },
      select: {
        id: true,
        status: true,
        lastClientMessageAt: true,
        lastAdvertiserMessageAt: true,
        nextFollowUpAt: true,
        aiLeadScore: true,
        createdAt: true,
      },
    }),
    prisma.visit.findMany({
      where: {
        ...visitWhere,
        scheduledAt: { gte: rangeStart, lt: rangeEnd },
      },
      select: { scheduledAt: true, status: true },
    }),
    prisma.conversation.groupBy({
      by: ["listingId"],
      where: { ...conversationWhere, lastClientMessageAt: { not: null } },
      _count: { listingId: true },
      orderBy: { _count: { listingId: "desc" } },
      take: 5,
    }),
    scope.kind === "independent"
      ? Promise.resolve(null)
      : prisma.organization.findUnique({
          where: { id: scope.organizationId },
          select: { name: true, logoUrl: true },
        }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    }),
  ]);

  const activeListings = listings.filter((item) => item.status === "ACTIVE").length;
  const pendingListings = listings.filter((item) => item.status !== "ACTIVE").length;

  const conversationsInRange = conversations.filter(
    (item) => item.createdAt >= rangeStart && item.createdAt < rangeEnd
  );

  const followUps = conversations.filter(
    (lead) => lead.nextFollowUpAt && lead.nextFollowUpAt <= now
  );
  const unanswered = conversations.filter((lead) => {
    if (!lead.lastClientMessageAt) return false;
    if (!lead.lastAdvertiserMessageAt) return true;
    return lead.lastAdvertiserMessageAt < lead.lastClientMessageAt;
  });
  const leadsCold = conversations.filter((lead) => lead.status === "COLD").length;

  const averageLeadScore = conversations
    .map((lead) => lead.aiLeadScore)
    .filter((score): score is number => typeof score === "number");
  const leadScore =
    averageLeadScore.length > 0
      ? Math.round(
          averageLeadScore.reduce((sum, score) => sum + score, 0) /
            averageLeadScore.length
        )
      : 0;

  const visitsToday = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= todayStart &&
      visit.scheduledAt < todayEnd
  ).length;
  const visitsNext7 = visits.filter(
    (visit) =>
      visit.status !== "CANCELLED" &&
      visit.scheduledAt >= todayStart &&
      visit.scheduledAt < next7End
  ).length;

  const listingMap = new Map(listings.map((item) => [item.id, item.title]));
  const topListings = topListingLeads.map((item) => ({
    title: listingMap.get(item.listingId) ?? "Imovel",
    leads: item._count.listingId,
  }));

  const bucketSize = period === "month" ? 7 : 1;
  const leadsBuckets = buildBuckets(
    rangeStart,
    rangeDays,
    conversationsInRange.map((item) => ({ date: item.createdAt })),
    bucketSize
  );
  const visitsBuckets = buildBuckets(
    rangeStart,
    rangeDays,
    visits.map((item) => ({ date: item.scheduledAt })),
    bucketSize
  );
  const labels =
    period === "month"
      ? ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5"].slice(0, leadsBuckets.length)
      : Array.from({ length: rangeDays }, (_, index) => {
          const date = addDaysUtc(rangeStart, index);
          return date.toLocaleDateString("pt-PT", { day: "2-digit", month: "short" });
        });

  return {
    generatedAt: now,
    period,
    periodLabel: period === "month" ? "Último mês" : "Última semana",
    orgName: org?.name ?? user?.name ?? "ProperIA",
    logoUrl: org?.logoUrl ?? null,
    summary: {
      activeListings,
      pendingListings,
      leadsTotal: conversationsInRange.length,
      unanswered: unanswered.length,
      followUps: followUps.length,
      visitsToday,
      visitsNext7,
      leadScore,
      leadsCold,
    },
    topListings,
    chart: {
      labels,
      leads: leadsBuckets,
      visits: visitsBuckets,
    },
  };
}

function formatDate(value: Date) {
  return value.toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function buildDocHtml(report: ReportData) {
  const rows = [
    ["Anúncios ativos", report.summary.activeListings],
    ["Aguardando aprovação", report.summary.pendingListings],
    ["Leads totais", report.summary.leadsTotal],
    ["Leads sem resposta", report.summary.unanswered],
    ["Follow-ups pendentes", report.summary.followUps],
    ["Visitas hoje", report.summary.visitsToday],
    ["Visitas próximos 7 dias", report.summary.visitsNext7],
    ["Score médio de leads", `${report.summary.leadScore}%`],
    ["Leads frios", report.summary.leadsCold],
  ];
  const topItems = report.topListings
    .map((item) => `<li>${item.title} — ${item.leads} leads</li>`)
    .join("");
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const logoUrl = report.logoUrl
    ? report.logoUrl.startsWith("/")
      ? `${baseUrl}${report.logoUrl}`
      : report.logoUrl
    : null;
  const logo = logoUrl
    ? `<img src="${logoUrl}" alt="${report.orgName}" style="height:48px; margin-bottom:16px;" />`
    : `<div style="font-size:18px;font-weight:700;margin-bottom:8px;">${report.orgName}</div>`;
  return `
  <html>
    <head>
      <meta charset="utf-8" />
      <title>Relatório ProperIA</title>
    </head>
    <body style="font-family:Arial, sans-serif; color:#0f172a; padding:24px;">
      ${logo}
      <h1 style="margin:0 0 6px;">Relatório do anunciante</h1>
      <p style="margin:0 0 18px; color:#64748b;">Gerado em ${formatDate(
        report.generatedAt
      )}</p>
      <p style="margin:0 0 18px; color:#64748b;">Período: ${report.periodLabel}</p>
      <table style="width:100%; border-collapse:collapse;">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:8px 6px; border-bottom:1px solid #e2e8f0;">${label}</td><td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; font-weight:bold;">${value}</td></tr>`
          )
          .join("")}
      </table>
      <h2 style="margin-top:20px;">Top anúncios</h2>
      <ul>${topItems || "<li>Sem dados suficientes.</li>"}</ul>
    </body>
  </html>`;
}

async function buildPdf(report: ReportData) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const margin = 48;
  let y = page.getHeight() - margin;

  const drawText = (
    text: string,
    size = 12,
    color = rgb(0.06, 0.09, 0.16),
    bold = false
  ) => {
    page.drawText(text, {
      x: margin,
      y,
      size,
      font: bold ? fontBold : font,
      color,
    });
    y -= size + 6;
  };

  drawText(report.orgName, 14, rgb(0.06, 0.09, 0.16), true);
  drawText("Relatório do anunciante", 18, rgb(0.06, 0.09, 0.16), true);
  drawText(`Gerado em ${formatDate(report.generatedAt)}`, 10, rgb(0.39, 0.46, 0.56));
  drawText(`Período: ${report.periodLabel}`, 10, rgb(0.39, 0.46, 0.56));
  y -= 8;

  const lines = [
    ["Anúncios ativos", String(report.summary.activeListings)],
    ["Aguardando aprovação", String(report.summary.pendingListings)],
    ["Leads totais", String(report.summary.leadsTotal)],
    ["Leads sem resposta", String(report.summary.unanswered)],
    ["Follow-ups pendentes", String(report.summary.followUps)],
    ["Visitas hoje", String(report.summary.visitsToday)],
    ["Visitas próximos 7 dias", String(report.summary.visitsNext7)],
    ["Score médio de leads", `${report.summary.leadScore}%`],
    ["Leads frios", String(report.summary.leadsCold)],
  ];
  lines.forEach(([label, value]) => {
    drawText(`${label}: ${value}`, 11);
  });

  y -= 6;
  drawText("Gráfico de leads e visitas", 12, rgb(0.06, 0.09, 0.16), true);

  const chartWidth = 420;
  const chartHeight = 140;
  const chartX = margin;
  const chartY = y - chartHeight;
  const maxValue = Math.max(...report.chart.leads, ...report.chart.visits, 1);
  const barGap = 6;
  const barWidth =
    report.chart.labels.length > 0
      ? (chartWidth - barGap * (report.chart.labels.length - 1)) /
        report.chart.labels.length
      : chartWidth;
  report.chart.labels.forEach((_, index) => {
    const leadsValue = report.chart.leads[index] ?? 0;
    const visitsValue = report.chart.visits[index] ?? 0;
    const leadsHeight = (leadsValue / maxValue) * chartHeight;
    const visitsHeight = (visitsValue / maxValue) * chartHeight;
    const x = chartX + index * (barWidth + barGap);
    page.drawRectangle({
      x,
      y: chartY,
      width: barWidth,
      height: leadsHeight,
      color: rgb(0.14, 0.54, 0.94),
      opacity: 0.8,
    });
    page.drawRectangle({
      x,
      y: chartY + leadsHeight,
      width: barWidth,
      height: visitsHeight,
      color: rgb(0.16, 0.73, 0.53),
      opacity: 0.8,
    });
  });
  y = chartY - 20;

  if (report.logoUrl) {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const logoUrl = report.logoUrl.startsWith("/")
        ? `${baseUrl}${report.logoUrl}`
        : report.logoUrl;
      const logoResponse = await fetch(logoUrl);
      if (logoResponse.ok) {
        const arrayBuffer = await logoResponse.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        const isPng = report.logoUrl.endsWith(".png");
        const image = isPng
          ? await pdfDoc.embedPng(bytes)
          : await pdfDoc.embedJpg(bytes);
        page.drawImage(image, {
          x: margin,
          y: page.getHeight() - margin - 52,
          width: 120,
          height: 36,
        });
      }
    } catch {
      // ignore logo load failures
    }
  } else {
    page.drawText(report.orgName, {
      x: margin,
      y: page.getHeight() - margin - 24,
      size: 12,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
  }

  drawText("Top anúncios", 12, rgb(0.06, 0.09, 0.16), true);
  if (!report.topListings.length) {
    drawText("Sem dados suficientes.", 10, rgb(0.39, 0.46, 0.56));
  } else {
    report.topListings.forEach((item) => {
      drawText(`• ${item.title} — ${item.leads} leads`, 10);
    });
  }

  return pdfDoc.save();
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "pdf";
  const periodParam = url.searchParams.get("period");
  const period =
    periodParam === "month" || periodParam === "week" ? periodParam : "week";
  const report = await buildReport(session.user.id, period);

  if (format === "doc") {
    const html = buildDocHtml(report);
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "application/msword",
        "Content-Disposition": `attachment; filename=relatorio-${Date.now()}.doc`,
      },
    });
  }

  const pdfBytes = await buildPdf(report);
  return new Response(pdfBytes, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename=relatorio-${Date.now()}.pdf`,
    },
  });
}
