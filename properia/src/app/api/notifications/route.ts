import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { listUserNotifications } from "@/services/notificationsService";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const notifications = await listUserNotifications(session.user.id, 40);
  return Response.json({ notifications });
}
