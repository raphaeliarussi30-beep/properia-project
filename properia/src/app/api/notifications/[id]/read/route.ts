import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { markNotificationRead } from "@/services/notificationsService";

export async function PATCH(
  _request: Request,
  { params }: { params: { id: string } | Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const resolvedParams = await params;
  const id = resolvedParams?.id;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const notification = await markNotificationRead(session.user.id, id);
  if (!notification) {
    return new Response(JSON.stringify({ error: "Notificacao nao encontrada." }), {
      status: 404,
    });
  }

  return Response.json({ notification });
}
