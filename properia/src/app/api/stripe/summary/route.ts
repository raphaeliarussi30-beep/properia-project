import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
      stripeCustomerId: true,
      stripeSubscriptionId: true,
      stripePriceId: true,
    },
  });

  if (!user?.stripeCustomerId) {
    return Response.json({
      subscription: null,
      invoices: [],
      paymentMethod: null,
    });
  }

  let subscription = null;
  if (user.stripeSubscriptionId) {
    subscription = await stripe.subscriptions.retrieve(
      user.stripeSubscriptionId,
      {
        expand: ["default_payment_method", "items.data.price"],
      }
    );
  }

  const invoices = await stripe.invoices.list({
    customer: user.stripeCustomerId,
    limit: 5,
  });

  const defaultPaymentMethod =
    subscription?.default_payment_method &&
    typeof subscription.default_payment_method !== "string"
      ? subscription.default_payment_method
      : null;

  return Response.json({
    subscription: subscription
      ? {
          id: subscription.id,
          status: subscription.status,
          priceId: subscription.items.data[0]?.price?.id ?? user.stripePriceId,
          currentPeriodEnd: subscription.current_period_end
            ? new Date(subscription.current_period_end * 1000)
            : null,
        }
      : null,
    paymentMethod: defaultPaymentMethod
      ? {
          brand: defaultPaymentMethod.card?.brand ?? null,
          last4: defaultPaymentMethod.card?.last4 ?? null,
          expMonth: defaultPaymentMethod.card?.exp_month ?? null,
          expYear: defaultPaymentMethod.card?.exp_year ?? null,
        }
      : null,
    invoices: invoices.data.map((invoice) => ({
      id: invoice.id,
      number: invoice.number,
      status: invoice.status,
      amountPaid: invoice.amount_paid,
      amountDue: invoice.amount_due,
      currency: invoice.currency,
      hostedInvoiceUrl: invoice.hosted_invoice_url,
      periodStart: invoice.period_start
        ? new Date(invoice.period_start * 1000)
        : null,
    })),
  });
}
