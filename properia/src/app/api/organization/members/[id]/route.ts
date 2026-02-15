import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import {
  getAdminScope,
  removeMember,
  updateMember,
} from "@/services/organizationMembersService";

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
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

  const body = (await request.json()) as Record<string, unknown>;
  const role = body.role ? String(body.role) : undefined;
  const region = body.region !== undefined ? String(body.region) : undefined;

  const updated = await updateMember(scope.organizationId, context.params.id, {
    role: role as "ADMIN" | "MANAGER" | "AGENT" | undefined,
    region: region === "" ? null : region,
  });
  if (!updated) {
    return new Response(JSON.stringify({ error: "Membro nao encontrado." }), {
      status: 404,
    });
  }

  return Response.json({ member: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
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

  const removed = await removeMember(scope.organizationId, context.params.id);
  if (!removed) {
    return new Response(JSON.stringify({ error: "Membro nao encontrado." }), {
      status: 404,
    });
  }

  return Response.json({ ok: true });
}
