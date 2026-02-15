import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { listAdvertiserVisits } from "@/services/visitsService";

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
