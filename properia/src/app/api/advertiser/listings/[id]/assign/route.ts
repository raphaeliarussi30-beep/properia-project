import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAdminScope } from "@/services/organizationMembersService";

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

  const scope = await getAdminScope(session.user.id);
  if (!scope) {
    return new Response(JSON.stringify({ error: "Acesso negado." }), {
      status: 403,
    });
  }

  const { id } = await params;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const body = (await request.json()) as { assignedAgentId?: string | null };
  const assignedAgentId =
    body.assignedAgentId === null
      ? null
      : body.assignedAgentId
      ? String(body.assignedAgentId)
      : undefined;

  if (assignedAgentId) {
    const member = await prisma.organizationMember.findFirst({
      where: {
        organizationId: scope.organizationId,
        userId: assignedAgentId,
        role: "AGENT",
      },
      select: { id: true },
    });
    if (!member) {
      return new Response(JSON.stringify({ error: "Agente invalido." }), {
        status: 400,
      });
    }
  }

  const listing = await prisma.listing.findFirst({
    where: { id, organizationId: scope.organizationId },
    select: { id: true },
  });
  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  const updated = await prisma.listing.update({
    where: { id },
    data: { assignedAgentId: assignedAgentId ?? null },
    include: {
      assignedAgent: { select: { id: true, name: true, email: true } },
    },
  });

  return Response.json({ listing: updated });
}
