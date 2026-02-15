import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const name = body.name ? String(body.name) : undefined;
  const email = body.email ? String(body.email).toLowerCase().trim() : undefined;
  const phone = body.phone ? String(body.phone).trim() : undefined;
  const preferences = Array.isArray(body.preferences)
    ? (body.preferences as string[]).map((item) => String(item))
    : undefined;

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return new Response(JSON.stringify({ error: "Email invalido." }), {
      status: 400,
    });
  }
  if (phone && !/^[0-9+()\-\s]{6,}$/.test(phone)) {
    return new Response(JSON.stringify({ error: "Telefone invalido." }), {
      status: 400,
    });
  }

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(name ? { name } : {}),
      ...(email ? { email } : {}),
      ...(phone ? { phone } : {}),
      ...(preferences ? { preferences } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
      preferences: true,
    },
  });

  return Response.json({ user: updated });
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      preferences: true,
      image: true,
      organizationMemberships: {
        select: {
          role: true,
          region: true,
          organization: {
            select: {
              id: true,
              name: true,
              inviteCode: true,
              managerInviteCode: true,
            },
          },
        },
        take: 1,
      },
    },
  });

  return Response.json({ user });
}
