import { getServerSession } from "next-auth";
import type { NextRequest } from "next/server";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as {
    assignedAgentId?: string | null;
    status?: string | null;
  };
  const assignedAgentId =
    body.assignedAgentId === null
      ? null
      : body.assignedAgentId
        ? String(body.assignedAgentId)
        : undefined;
  const status =
    body.status === null ? null : body.status ? String(body.status) : undefined;
  const allowedStatus = new Set([
    "NEW",
    "ACTIVE",
    "COLD",
    "VISIT",
    "OFFER",
    "WON",
    "LOST",
    "ARCHIVED",
  ]);

  const membership = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true, role: true },
  });

  if (!membership) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 403,
    });
  }

  const conversation = await prisma.conversation.findFirst({
    where: {
      id,
      organizationId: membership.organizationId,
    },
    select: { id: true, organizationId: true, assignedAgentId: true },
  });

  if (!conversation) {
    return new Response(JSON.stringify({ error: "Lead nao encontrado." }), {
      status: 404,
    });
  }

  if (assignedAgentId) {
    if (membership.role === "AGENT") {
      return new Response(JSON.stringify({ error: "Sem permissao." }), {
        status: 403,
      });
    }
    const member = await prisma.organizationMember.findFirst({
      where: {
        userId: assignedAgentId,
        organizationId: membership.organizationId,
      },
      select: { id: true },
    });
    if (!member) {
      return new Response(JSON.stringify({ error: "Corretor invalido." }), {
        status: 400,
      });
    }
  }

  if (status !== undefined && (status === null || !allowedStatus.has(status))) {
    return new Response(JSON.stringify({ error: "Status invalido." }), {
      status: 400,
    });
  }

  if (
    membership.role === "AGENT" &&
    status !== undefined &&
    conversation.assignedAgentId !== session.user.id
  ) {
    return new Response(JSON.stringify({ error: "Sem permissao." }), {
      status: 403,
    });
  }

  const updated = await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      ...(assignedAgentId !== undefined ? { assignedAgentId } : {}),
      ...(status !== undefined ? { status: status ?? undefined } : {}),
    },
    select: {
      id: true,
      status: true,
      assignedAgent: {
        select: { id: true, name: true },
      },
    },
  });

  return Response.json({
    conversation: {
      id: updated.id,
      status: updated.status,
      assignedAgent: updated.assignedAgent
        ? { id: updated.assignedAgent.id, name: updated.assignedAgent.name }
        : null,
    },
  });
}
