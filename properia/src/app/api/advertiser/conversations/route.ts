import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  listScopedConversations,
  resolveConversationScope,
} from "@/services/conversationsService";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const scope = await resolveConversationScope(session.user.id);
  const conversations = await listScopedConversations(scope, session.user.id);
  const listingIds = Array.from(
    new Set(conversations.map((conversation) => conversation.listing.id))
  );
  const clientIds = Array.from(
    new Set(conversations.map((conversation) => conversation.client.id))
  );
  const now = new Date();
  const visits = listingIds.length
    ? await prisma.visit.findMany({
        where: {
          listingId: { in: listingIds },
          clientId: { in: clientIds },
          status: { not: "CANCELLED" },
        },
        orderBy: { scheduledAt: "asc" },
        select: { listingId: true, clientId: true, scheduledAt: true },
      })
    : [];
  const visitMap = new Map<
    string,
    { next?: Date; lastPast?: Date }
  >();
  visits.forEach((visit) => {
    const key = `${visit.listingId}:${visit.clientId}`;
    const entry = visitMap.get(key) ?? {};
    if (visit.scheduledAt >= now) {
      if (!entry.next) entry.next = visit.scheduledAt;
    } else {
      entry.lastPast = visit.scheduledAt;
    }
    visitMap.set(key, entry);
  });

  return Response.json({
    conversations: conversations.map((conversation) => {
      const lastMessage = conversation.messages[0];
      const lastMessageAt = lastMessage?.createdAt ?? null;
      const advertiserLastReadAt = conversation.advertiserLastReadAt ?? null;
      const unread =
        !!lastMessageAt &&
        (!advertiserLastReadAt || lastMessageAt > advertiserLastReadAt) &&
        lastMessage?.senderId !== session.user.id;
      return {
        id: conversation.id,
        organizationId: conversation.organizationId ?? null,
        assignedAgent: conversation.assignedAgent
          ? {
              id: conversation.assignedAgent.id,
              name: conversation.assignedAgent.name,
            }
          : null,
        aiSummary: conversation.aiSummary ?? null,
        aiLeadScore: conversation.aiLeadScore ?? null,
        aiPreferences: conversation.aiPreferences ?? null,
        status: conversation.status,
        nextFollowUpAt: conversation.nextFollowUpAt ?? null,
        nextVisitAt: (() => {
          const key = `${conversation.listing.id}:${conversation.client.id}`;
          const entry = visitMap.get(key);
          return entry?.next ?? entry?.lastPast ?? null;
        })(),
        listing: {
          id: conversation.listing.id,
          title: conversation.listing.title,
          price: conversation.listing.price,
        },
        client: conversation.client,
        lastMessage: lastMessage?.body ?? null,
        lastMessageAt,
        lastMessageSenderId: lastMessage?.senderId ?? null,
        unread,
      };
    }),
  });
}
