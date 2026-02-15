import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const resolved = await params;
  const id = resolved?.id;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const body = (await request.json()) as { nextFollowUpAt?: string | null };
  const nextFollowUpAt =
    body.nextFollowUpAt === null
      ? null
      : body.nextFollowUpAt
        ? String(body.nextFollowUpAt)
        : undefined;

  if (nextFollowUpAt !== undefined && nextFollowUpAt !== null) {
    const parsed = new Date(nextFollowUpAt);
    if (Number.isNaN(parsed.getTime())) {
      return new Response(JSON.stringify({ error: "Data invalida." }), {
        status: 400,
      });
    }
  }

  const scope = await resolveConversationScope(session.user.id);
  const where =
    scope.kind === "independent"
      ? { id, advertiserId: session.user.id, organizationId: null }
      : scope.kind === "org-agent"
        ? { id, organizationId: scope.organizationId, assignedAgentId: scope.userId }
        : { id, organizationId: scope.organizationId };

  const existing = await prisma.conversation.findFirst({
    where,
    select: { id: true },
  });
  if (!existing) {
    return new Response(JSON.stringify({ error: "Lead nao encontrado." }), {
      status: 404,
    });
  }

  const updated = await prisma.conversation.update({
    where: { id },
    data: {
      ...(nextFollowUpAt !== undefined
        ? {
            nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : null,
          }
        : {}),
    },
    select: { id: true, nextFollowUpAt: true },
  });

  return Response.json({
    conversation: {
      id: updated.id,
      nextFollowUpAt: updated.nextFollowUpAt,
    },
  });
}
