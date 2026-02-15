import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { cancelClientVisit } from "@/services/visitsService";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(_: Request, { params }: Params) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }
  if (!id) {
    return new Response(JSON.stringify({ error: "Visita nao encontrada." }), {
      status: 404,
    });
  }

  const updated = await cancelClientVisit(session.user.id, id);
  if (!updated) {
    return new Response(JSON.stringify({ error: "Visita nao encontrada." }), {
      status: 404,
    });
  }

  return Response.json({ visit: updated });
}
