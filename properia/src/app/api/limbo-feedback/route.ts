import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ENABLE_LIMBO_LEARNING = process.env.ENABLE_LIMBO_LEARNING === "true";

export async function POST(request: Request) {
  if (!ENABLE_LIMBO_LEARNING) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const body = (await request.json().catch(() => null)) as
    | { queryText?: string; selectedIntents?: string[] }
    | null;
  const queryText = body?.queryText?.trim();
  const selectedIntents = (body?.selectedIntents ?? []).filter(Boolean);
  if (!queryText || !selectedIntents.length) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await prisma.trainingExample.create({
    data: {
      queryText,
      labelsJson: { intents: selectedIntents },
      usedInTraining: false,
    },
  });

  return NextResponse.json({ ok: true });
}
