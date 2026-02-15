import { prisma } from "@/lib/prisma";

type NotificationInput = {
  userId: string;
  type: "message" | "visit";
  title: string;
  body: string;
  clientName?: string | null;
  listingTitle?: string | null;
  href?: string | null;
  createdAt?: Date;
};

export async function createNotification(input: NotificationInput) {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      clientName: input.clientName ?? null,
      listingTitle: input.listingTitle ?? null,
      href: input.href ?? null,
      createdAt: input.createdAt ?? new Date(),
    },
  });
}

export async function listUserNotifications(userId: string, limit = 30) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function markNotificationRead(userId: string, id: string) {
  const existing = await prisma.notification.findFirst({
    where: { id, userId },
  });
  if (!existing) return null;
  return prisma.notification.update({
    where: { id },
    data: { readAt: new Date() },
  });
}
