import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { createClientVisit, listClientVisits } from "@/services/visitsService";

function parseDate(value: unknown) {
  const date = new Date(String(value ?? ""));
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const visits = await listClientVisits(session.user.id);
  return Response.json({ visits });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const listingId = String(body.listingId ?? "");
  const scheduledAt = parseDate(body.scheduledAt);
  const notes = body.notes ? String(body.notes) : null;

  if (!listingId || !scheduledAt) {
    return new Response(
      JSON.stringify({ error: "listingId e scheduledAt sao obrigatorios." }),
      { status: 400 }
    );
  }

  const visit = await createClientVisit(session.user.id, {
    listingId,
    scheduledAt,
    notes,
  });

  if (!visit) {
    return new Response(
      JSON.stringify({ error: "Imovel sem anunciante vinculado." }),
      { status: 400 }
    );
  }

  return Response.json({ visit }, { status: 201 });
}
