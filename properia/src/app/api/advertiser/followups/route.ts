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
  const clientId = url.searchParams.get("clientId") ?? "";

  const scope = await resolveConversationScope(session.user.id);
  const conversationWhere =
    scope.kind === "independent"
      ? { advertiserId: session.user.id, organizationId: null }
      : scope.kind === "org-agent"
        ? { organizationId: scope.organizationId, assignedAgentId: scope.userId }
        : { organizationId: scope.organizationId };

  const followups = await prisma.conversation.findMany({
    where: {
      ...conversationWhere,
      nextFollowUpAt: { not: null },
      status: { notIn: ["WON", "LOST", "ARCHIVED"] },
      ...(listingId ? { listingId } : {}),
      ...(clientId ? { clientId } : {}),
    },
    orderBy: { nextFollowUpAt: "asc" },
    select: {
      id: true,
      status: true,
      nextFollowUpAt: true,
      listing: { select: { id: true, title: true } },
      client: { select: { id: true, name: true, email: true } },
    },
  });

  return Response.json({ followups });
}
