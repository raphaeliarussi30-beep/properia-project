import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { updateAdvertiserListingStatus } from "@/services/advertiserListingsService";

type Params = {
  params: Promise<{ id: string }>;
};

const allowedStatuses = new Set(["ACTIVE", "INACTIVE"]);

export async function PATCH(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const { id } = await params;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const body = (await request.json()) as { status?: string };
  const status = body.status ? String(body.status) : "";
  if (!allowedStatuses.has(status)) {
    return new Response(JSON.stringify({ error: "Status invalido." }), {
      status: 400,
    });
  }

  const listing = await updateAdvertiserListingStatus(
    session.user.id,
    id,
    status
  );
  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  return Response.json({ listing });
}
