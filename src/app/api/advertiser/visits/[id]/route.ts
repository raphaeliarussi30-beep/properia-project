import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { updateAdvertiserVisit } from "@/services/visitsService";

function parseDate(value: unknown) {
  const date = new Date(String(value ?? ""));
  return Number.isNaN(date.getTime()) ? null : date;
}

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

  const body = (await request.json()) as Record<string, unknown>;
  const status = body.status ? String(body.status) : undefined;
  const scheduledAt = body.scheduledAt ? parseDate(body.scheduledAt) : undefined;
  const notes = body.notes ? String(body.notes) : undefined;

  const updated = await updateAdvertiserVisit(session.user.id, context.params.id, {
    status,
    scheduledAt: scheduledAt ?? undefined,
    notes,
  });

  if (!updated) {
    return new Response(JSON.stringify({ error: "Visita nao encontrada." }), {
      status: 404,
    });
  }

  return Response.json({ visit: updated });
}
