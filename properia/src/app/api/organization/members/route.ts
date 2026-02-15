import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import {
  getAdminScope,
  listOrganizationMembers,
} from "@/services/organizationMembersService";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const scope = await getAdminScope(session.user.id);
  if (!scope) {
    return new Response(JSON.stringify({ error: "Acesso negado." }), {
      status: 403,
    });
  }

  const members = await listOrganizationMembers(scope.organizationId);
  return Response.json({
    organization: { id: scope.organizationId, name: scope.organization.name },
    members,
  });
}
