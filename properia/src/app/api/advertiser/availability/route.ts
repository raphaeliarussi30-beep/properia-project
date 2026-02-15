import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getAdvertiserAvailability,
  normalizeAvailability,
} from "@/services/availabilityService";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
};

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const availability = await getAdvertiserAvailability(session.user.id);
  return Response.json({ availability });
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as {
    start?: string;
    end?: string;
    duration?: number;
  };
  const start = body.start ? String(body.start) : undefined;
  const end = body.end ? String(body.end) : undefined;
  if (start && !timePattern.test(start)) {
    return new Response(JSON.stringify({ error: "Horario inicial invalido." }), {
      status: 400,
    });
  }
  if (end && !timePattern.test(end)) {
    return new Response(JSON.stringify({ error: "Horario final invalido." }), {
      status: 400,
    });
  }

  const availability = normalizeAvailability({
    start,
    end,
    duration: body.duration,
  });
  if (toMinutes(availability.start) >= toMinutes(availability.end)) {
    return new Response(
      JSON.stringify({ error: "Horario inicial deve ser antes do final." }),
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      availabilityStart: availability.start,
      availabilityEnd: availability.end,
      availabilityDuration: availability.duration,
    },
  });

  return Response.json({ availability });
}
