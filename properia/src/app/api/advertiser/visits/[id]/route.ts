import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { updateAdvertiserVisitStatus } from "@/services/visitsService";

const allowedStatuses = new Set(["REQUESTED", "CONFIRMED", "CANCELLED"]);

export async function PATCH(request: Request) {
  const { pathname } = new URL(request.url);
  const id = pathname.split("/").pop() ?? "";
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as { status?: string };
  const status = body.status ? String(body.status) : "";
  if (!allowedStatuses.has(status)) {
    return new Response(JSON.stringify({ error: "Status invalido." }), {
      status: 400,
    });
  }

  const updated = await updateAdvertiserVisitStatus(session.user.id, id, status);

  if (!updated) {
    return new Response(JSON.stringify({ error: "Visita nao encontrada." }), {
      status: 404,
    });
  }

  return Response.json({ visit: updated });
}
