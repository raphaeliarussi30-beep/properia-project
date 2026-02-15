import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { createClientVisit, listClientVisits } from "@/services/visitsService";
import { emitNotification } from "@/lib/notifications";
import { createNotification } from "@/services/notificationsService";
import { prisma } from "@/lib/prisma";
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

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { advertiserId: true },
  });
  if (!listing?.advertiserId) {
    return new Response(
      JSON.stringify({ error: "Imovel sem anunciante vinculado." }),
      { status: 400 }
    );
  }
  const availability = await getAdvertiserAvailability(listing.advertiserId);
  if (!isWithinAvailability(scheduledAt, availability)) {
    return new Response(
      JSON.stringify({ error: "Horario fora da disponibilidade." }),
      { status: 400 }
    );
  }

  const conflict = await prisma.visit.findFirst({
    where: {
      listingId,
      status: "CONFIRMED",
      scheduledAt,
    },
    select: { id: true },
  });
  if (conflict) {
    return new Response(
      JSON.stringify({ error: "Já existe uma visita confirmada nesse horário." }),
      { status: 409 }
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

  const clientLabel = session.user.name ?? session.user.email ?? "Cliente";
  const notification = await createNotification({
    userId: visit.advertiserId,
    type: "visit",
    title: "Nova visita agendada",
    body: "Visita solicitada pelo cliente.",
    clientName: clientLabel,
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
