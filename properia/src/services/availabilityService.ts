import { prisma } from "@/lib/prisma";

export type AvailabilitySettings = {
  start: string;
  end: string;
  duration: number;
};

const defaultAvailability: AvailabilitySettings = {
  start: "09:00",
  end: "19:00",
  duration: 60,
};

const toMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
};

export async function getAdvertiserAvailability(
  advertiserId: string
): Promise<AvailabilitySettings> {
  const user = await prisma.user.findUnique({
    where: { id: advertiserId },
    select: {
      availabilityStart: true,
      availabilityEnd: true,
      availabilityDuration: true,
    },
  });
  if (!user) return defaultAvailability;
  return {
    start: user.availabilityStart ?? defaultAvailability.start,
    end: user.availabilityEnd ?? defaultAvailability.end,
    duration: user.availabilityDuration ?? defaultAvailability.duration,
  };
}

export function isWithinAvailability(
  scheduledAt: Date,
  availability: AvailabilitySettings
) {
  const slotMinutes = scheduledAt.getHours() * 60 + scheduledAt.getMinutes();
  const startMinutes = toMinutes(availability.start);
  const endMinutes = toMinutes(availability.end);
  return (
    slotMinutes >= startMinutes &&
    slotMinutes + availability.duration <= endMinutes
  );
}

export function normalizeAvailability(input: Partial<AvailabilitySettings>) {
  const start = input.start ?? defaultAvailability.start;
  const end = input.end ?? defaultAvailability.end;
  const duration = Math.max(15, Math.min(240, input.duration ?? defaultAvailability.duration));
  return { start, end, duration };
}
