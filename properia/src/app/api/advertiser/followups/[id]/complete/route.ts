import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(_: Request, { params }: Params) {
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

  const scope = await resolveConversationScope(session.user.id);
  const where =
    scope.kind === "independent"
      ? { id, advertiserId: session.user.id, organizationId: null }
      : scope.kind === "org-agent"
        ? { id, organizationId: scope.organizationId, assignedAgentId: scope.userId }
        : { id, organizationId: scope.organizationId };

  const conversation = await prisma.conversation.findFirst({
    where,
    select: { id: true },
  });
  if (!conversation) {
    return new Response(JSON.stringify({ error: "Follow-up nao encontrado." }), {
      status: 404,
    });
  }

  const updated = await prisma.conversation.update({
    where: { id },
    data: { nextFollowUpAt: null },
  });

  return Response.json({ conversation: updated });
}
