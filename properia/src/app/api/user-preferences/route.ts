import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const record = await prisma.userPreference.findUnique({
    where: { userId: session.user.id },
    select: { intentsJson: true },
  });

  const intents = Array.isArray(record?.intentsJson)
    ? (record?.intentsJson as string[])
    : [];

  return Response.json({ intents });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const queryText = body.queryText ? String(body.queryText) : null;
  const selectedIntents = Array.isArray(body.selectedIntents)
    ? (body.selectedIntents as string[]).map((item) => String(item))
    : [];

  const record = await prisma.userPreference.upsert({
    where: { userId: session.user.id },
    update: {
      intentsJson: selectedIntents,
      ...(queryText ? { queryText } : {}),
    },
    create: {
      userId: session.user.id,
      intentsJson: selectedIntents,
      ...(queryText ? { queryText } : {}),
    },
    select: { intentsJson: true },
  });

  const intents = Array.isArray(record.intentsJson)
    ? (record.intentsJson as string[])
    : [];

  return Response.json({ intents });
}
