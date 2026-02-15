import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import {
  createAdvertiserVisit,
  listAdvertiserVisits,
} from "@/services/visitsService";
import { emitNotification } from "@/lib/notifications";
import { createNotification } from "@/services/notificationsService";
import {
  getAdvertiserAvailability,
  isWithinAvailability,
} from "@/services/availabilityService";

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

  const visits = await listAdvertiserVisits(session.user.id);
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
  const clientEmail = String(body.clientEmail ?? "");
  const scheduledAt = parseDate(body.scheduledAt);
  const notes = body.notes ? String(body.notes) : null;

  if (!listingId || !clientEmail || !scheduledAt) {
    return new Response(
      JSON.stringify({
        error: "listingId, clientEmail e scheduledAt sao obrigatorios.",
      }),
      { status: 400 }
    );
  }

  const availability = await getAdvertiserAvailability(session.user.id);
  if (!isWithinAvailability(scheduledAt, availability)) {
    return new Response(
      JSON.stringify({ error: "Horario fora da disponibilidade." }),
      { status: 400 }
    );
  }

  const visit = await createAdvertiserVisit(session.user.id, {
    listingId,
    clientEmail,
    scheduledAt,
    notes,
  });

  if (!visit) {
    return new Response(
      JSON.stringify({
        error: "Cliente ou imovel nao encontrado para este anunciante.",
      }),
      { status: 400 }
    );
  }

  const notification = await createNotification({
    userId: visit.advertiserId,
    type: "visit",
    title: "Nova visita agendada",
    body: "Visita confirmada pelo anunciante.",
    clientName: visit.client?.name ?? "Cliente",
    listingTitle: visit.listing?.title ?? "Imovel",
    href: "/anunciante/calendario",
    createdAt: visit.scheduledAt,
  });

  emitNotification(visit.advertiserId, {
    id: notification.id,
    type: "visit",
    title: notification.title,
    body: notification.body,
    clientName: notification.clientName,
    listingTitle: notification.listingTitle,
    href: notification.href ?? undefined,
    createdAt: notification.createdAt.toISOString(),
  });

  return Response.json({ visit }, { status: 201 });
}
