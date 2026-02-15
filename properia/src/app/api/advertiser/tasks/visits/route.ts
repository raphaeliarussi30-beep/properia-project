import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const url = new URL(request.url);
  const listingId = url.searchParams.get("listingId") ?? "";
  if (!listingId) {
    return new Response(JSON.stringify({ error: "listingId obrigatorio." }), {
      status: 400,
    });
  }

  const periodRaw = url.searchParams.get("period");
  const periodDays = periodRaw ? Math.max(1, Number(periodRaw)) : 30;
  const period = Number.isFinite(periodDays) ? periodDays : 30;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - period);

  const scope = await resolveConversationScope(session.user.id);
  const listingWhere =
    scope.kind === "independent"
      ? { advertiserId: session.user.id }
      : { organizationId: scope.organizationId };

  const listing = await prisma.listing.findFirst({
    where: { id: listingId, ...listingWhere },
    select: { id: true },
  });

  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  const visits = await prisma.visit.findMany({
    where: {
      listingId,
      status: "REQUESTED",
      createdAt: { gte: cutoff },
    },
    orderBy: { scheduledAt: "asc" },
    select: {
      id: true,
      scheduledAt: true,
      client: { select: { id: true, name: true, email: true } },
    },
  });

  return Response.json({
    visits: visits.map((visit) => ({
      id: visit.id,
      scheduledAt: visit.scheduledAt.toISOString(),
      client: visit.client,
    })),
  });
}
