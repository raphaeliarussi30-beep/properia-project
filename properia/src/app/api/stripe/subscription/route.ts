import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SubscriptionBody = {
  priceId?: string;
  paymentMethodId?: string;
};

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as SubscriptionBody;
  const priceId = body.priceId ? String(body.priceId) : "";
  const paymentMethodId = body.paymentMethodId
    ? String(body.paymentMethodId)
    : undefined;

  if (!priceId) {
    return new Response(JSON.stringify({ error: "priceId obrigatorio." }), {
      status: 400,
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      stripeCustomerId: true,
      stripeSubscriptionId: true,
    },
  });

  if (!user) {
    return new Response(JSON.stringify({ error: "Usuario nao encontrado." }), {
      status: 404,
    });
  }

  let customerId = user.stripeCustomerId ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      name: user.name ?? undefined,
      metadata: { userId: user.id },
    });
    customerId = customer.id;

    await prisma.user.update({
      where: { id: user.id },
      data: { stripeCustomerId: customerId },
    });
  }

  let subscription;
  if (user.stripeSubscriptionId) {
    const current = await stripe.subscriptions.retrieve(
      user.stripeSubscriptionId,
      { expand: ["items.data.price"] }
    );
    const itemId = current.items.data[0]?.id;
    if (!itemId) {
      return new Response(
        JSON.stringify({ error: "Assinatura sem item ativo." }),
        { status: 400 }
      );
    }

    subscription = await stripe.subscriptions.update(
      user.stripeSubscriptionId,
      {
        items: [{ id: itemId, price: priceId }],
        ...(paymentMethodId
          ? { default_payment_method: paymentMethodId }
          : {}),
        proration_behavior: "create_prorations",
        expand: ["latest_invoice.payment_intent", "items.data.price"],
      }
    );
  } else {
    subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      ...(paymentMethodId ? { default_payment_method: paymentMethodId } : {}),
      expand: ["latest_invoice.payment_intent", "items.data.price"],
    });
  }

  const subscriptionPriceId = subscription.items.data[0]?.price?.id ?? priceId;
  const currentPeriodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000)
    : null;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      stripeSubscriptionId: subscription.id,
      stripePriceId: subscriptionPriceId,
      stripeCurrentPeriodEnd: currentPeriodEnd,
    },
  });

  return Response.json({
    subscription: {
      id: subscription.id,
      status: subscription.status,
      priceId: subscriptionPriceId,
      currentPeriodEnd,
    },
  });
}
