import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const url = new URL(request.url);
  const listingId = url.searchParams.get("listingId") ?? "";
  if (!listingId) {
    return new Response(JSON.stringify({ error: "listingId obrigatorio." }), {
      status: 400,
    });
  }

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

  const listing = await prisma.listing.findFirst({
    where: { id: listingId, ...listingWhere },
    select: { id: true },
  });

  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  const conversations = await prisma.conversation.findMany({
    where: {
      listingId,
      lastClientMessageAt: { not: null },
      status: { notIn: ["WON", "LOST", "ARCHIVED"] },
      OR: [
        { createdAt: { gte: cutoff } },
        { lastClientMessageAt: { gte: cutoff } },
        { lastAdvertiserMessageAt: { gte: cutoff } },
        { nextFollowUpAt: { gte: cutoff } },
      ],
    },
    orderBy: [{ lastClientMessageAt: "desc" }, { createdAt: "desc" }],
    include: {
      client: { select: { id: true, name: true, email: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  const pending = conversations.filter((lead) => {
    if (!lead.lastClientMessageAt) return false;
    if (!lead.lastAdvertiserMessageAt) return true;
    return lead.lastAdvertiserMessageAt < lead.lastClientMessageAt;
  });

  return Response.json({
    conversations: pending.map((lead) => ({
      id: lead.id,
      client: lead.client,
      lastClientMessageAt: lead.lastClientMessageAt?.toISOString() ?? null,
      lastMessage: lead.messages[0]?.body ?? null,
    })),
  });
}
