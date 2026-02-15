import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPriceAlert, upsertPriceAlert } from "@/services/priceAlertsService";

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

  const alert = await getPriceAlert(session.user.id, listingId);
  return Response.json({ alert });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as {
    listingId?: string;
    targetPrice?: number;
    active?: boolean;
  };
  const listingId = String(body.listingId ?? "");
  const targetPrice = Number(body.targetPrice ?? 0);
  const active = Boolean(body.active);
  if (!listingId || !targetPrice || Number.isNaN(targetPrice)) {
    return new Response(
      JSON.stringify({ error: "listingId e targetPrice obrigatorios." }),
      { status: 400 }
    );
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true },
  });
  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  const alert = await upsertPriceAlert(
    session.user.id,
    listingId,
    Math.round(targetPrice),
    active
  );
  return Response.json({ alert });
}
