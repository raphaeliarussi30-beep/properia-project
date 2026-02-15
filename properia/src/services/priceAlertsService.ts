import { prisma } from "@/lib/prisma";
import { sendPriceAlertEmail } from "@/lib/mailer";

export async function getPriceAlert(userId: string, listingId: string) {
  return prisma.priceAlert.findUnique({
    where: { userId_listingId: { userId, listingId } },
  });
}

export async function upsertPriceAlert(
  userId: string,
  listingId: string,
  targetPrice: number,
  active: boolean
) {
  return prisma.priceAlert.upsert({
    where: { userId_listingId: { userId, listingId } },
    update: {
      targetPrice,
      active,
      triggeredAt: active ? null : undefined,
    },
    create: {
      userId,
      listingId,
      targetPrice,
      active,
    },
  });
}

export async function triggerPriceAlerts(listingId: string, newPrice: number) {
  console.info("[price-alerts] checking alerts", { listingId, newPrice });
  const alerts = await prisma.priceAlert.findMany({
    where: {
      listingId,
      active: true,
      targetPrice: { gte: newPrice },
    },
    include: {
      user: { select: { name: true, email: true } },
      listing: {
        select: {
          id: true,
          slug: true,
          title: true,
          location: true,
          price: true,
          images: true,
        },
      },
    },
  });

  if (!alerts.length) return;

  console.info("[price-alerts] alerts to notify", {
    listingId,
    count: alerts.length,
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const tasks = alerts.map(async (alert) => {
    const to = alert.user.email;
    if (!to) return null;
    console.info("[price-alerts] sending email", {
      listingId,
      alertId: alert.id,
      to,
    });
    const listingUrl = `${baseUrl}/imoveis/${alert.listing.slug ?? alert.listing.id}`;
    await sendPriceAlertEmail({
      to,
      name: alert.user.name,
      listingTitle: alert.listing.title,
      listingLocation: alert.listing.location,
      price: alert.listing.price.toLocaleString("pt-PT", {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 0,
      }),
      listingUrl,
      imageUrl: alert.listing.images?.[0] ?? null,
    });
    return alert.id;
  });

  const results = await Promise.allSettled(tasks);
  const sentIds = results
    .filter(
      (result): result is PromiseFulfilledResult<string | null> =>
        result.status === "fulfilled"
    )
    .map((result) => result.value)
    .filter((id): id is string => Boolean(id));

  if (sentIds.length) {
    await prisma.priceAlert.updateMany({
      where: { id: { in: sentIds } },
      data: { active: false, triggeredAt: new Date() },
    });
  }
}
