"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { AdminBreadcrumb } from "@/components/advertiser/AdminBreadcrumb";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";

import { Button } from "@/components/ui/button";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

const plans = [
  {
    name: "Start",
    amount: 0,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_START ?? "",
    features: ["2 anuncios ativos", "Suporte basico", "Relatorios mensais"],
  },
  {
    name: "Growth",
    amount: 39,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_GROWTH ?? "",
    features: ["10 anuncios ativos", "Leads ilimitados", "Insights semanais"],
  },
  {
    name: "Prime",
    amount: 59,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRIME ?? "",
    features: ["Anuncios ilimitados", "Equipe dedicada", "Destaque premium"],
  },
];

type InvoiceSummary = {
  id: string;
  number: string | null;
  status: string | null;
  amountPaid: number;
  amountDue: number;
  currency: string;
  hostedInvoiceUrl: string | null;
  periodStart: string | null;
};

type Summary = {
  subscription: {
    id: string;
    status: string;
    priceId: string | null;
    currentPeriodEnd: string | null;
  } | null;
  paymentMethod: {
    brand: string | null;
    last4: string | null;
    expMonth: number | null;
    expYear: number | null;
  } | null;
  invoices: InvoiceSummary[];
};

function formatCurrency(value: number, currency = "EUR") {
  return new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

type BillingFormProps = {
  priceId: string;
  onCompleted: () => Promise<void>;
};

function BillingForm({ priceId, onCompleted }: BillingFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    if (!priceId) {
      setMessage("Selecione um plano valido.");
      return;
    }

    setStatus("loading");
    setMessage(null);

    const { error, setupIntent } = await stripe.confirmSetup({
      elements,
      redirect: "if_required",
    });

    if (error) {
      setMessage(error.message ?? "Nao foi possivel salvar o cartao.");
      setStatus("idle");
      return;
    }

    const paymentMethodId =
      setupIntent && typeof setupIntent.payment_method === "string"
        ? setupIntent.payment_method
        : null;

    if (!paymentMethodId) {
      setMessage("Nao foi possivel obter o metodo de pagamento.");
      setStatus("idle");
      return;
    }

    const response = await fetch("/api/stripe/subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceId, paymentMethodId }),
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setMessage(payload.error ?? "Erro ao criar/atualizar assinatura.");
      setStatus("idle");
      return;
    }

    await onCompleted();
    setStatus("success");
    setMessage("Assinatura atualizada com sucesso.");
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
      <PaymentElement />
      {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
      <Button className="rounded-full" disabled={!stripe || status === "loading"}>
        {status === "loading" ? "Processando..." : "Confirmar pagamento"}
      </Button>
    </form>
  );
}

export default function AdvertiserFinancePage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState(
    plans[1]?.priceId ?? ""
  );
  const [isSubmittingFreePlan, setIsSubmittingFreePlan] = useState(false);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [isLoadingSetup, setIsLoadingSetup] = useState(false);

  const currentPlan = useMemo(
    () =>
      plans.find(
        (plan) => plan.priceId && plan.priceId === summary?.subscription?.priceId
      ) ?? null,
    [summary]
  );
  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.priceId === selectedPlanId) ?? null,
    [selectedPlanId]
  );

  const refreshSummary = useCallback(async () => {
    setIsLoadingSummary(true);
    const response = await fetch("/api/stripe/summary");
    if (response.ok) {
      const payload = (await response.json()) as Summary;
      setSummary(payload);
      if (payload.subscription?.priceId) {
        setSelectedPlanId(payload.subscription.priceId);
      }
    }
    setIsLoadingSummary(false);
  }, []);

  const refreshSetupIntent = useCallback(async () => {
    if (!stripePromise) return;
    setIsLoadingSetup(true);
    const response = await fetch("/api/stripe/setup-intent", { method: "POST" });
    if (response.ok) {
      const payload = (await response.json()) as { clientSecret: string };
      setClientSecret(payload.clientSecret);
    }
    setIsLoadingSetup(false);
  }, []);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary, refreshSetupIntent]);

  useEffect(() => {
    if (!selectedPlan || selectedPlan.amount === 0) {
      setClientSecret(null);
      return;
    }
    void refreshSetupIntent();
  }, [refreshSetupIntent, selectedPlan]);

  const nextChargeLabel = summary?.subscription?.currentPeriodEnd
    ? `${currentPlan ? formatCurrency(currentPlan.amount) : ""} -" ${formatDate(
        summary.subscription.currentPeriodEnd
      )}`
    : "Sem assinatura ativa";

  const paymentLabel = summary?.paymentMethod?.last4
    ? `${summary.paymentMethod.brand ?? "Cartao"} •••• ${
        summary.paymentMethod.last4
      }`
    : "Nenhum metodo salvo";

  const handleFreePlan = async () => {
    if (!selectedPlanId) return;
    setIsSubmittingFreePlan(true);
    const response = await fetch("/api/stripe/subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceId: selectedPlanId }),
    });
    setIsSubmittingFreePlan(false);
    if (response.ok) {
      await refreshSummary();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <AdminBreadcrumb label="Financeiro" />
      <section className="surface-card animate-float-in p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Financeiro
              </p>
              <h2 className="mt-2 text-3xl font-semibold">
                Controle de faturas e plano
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                Acompanhe pagamentos, invoices e upgrades.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => void refreshSetupIntent()}
              >
                Atualizar cartao
              </Button>
              <Button
                className="rounded-full"
                onClick={() => void refreshSetupIntent()}
              >
                Alterar plano
              </Button>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] min-w-0">
          <div className="surface-card animate-float-in p-6">
            <h3 className="text-lg font-semibold">Resumo financeiro</h3>
            <div className="mt-4 grid gap-3 text-sm">
              <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                <span>Proxima cobranca</span>
                <span className="font-semibold text-zinc-900">
                  {isLoadingSummary ? "Carregando..." : nextChargeLabel}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                <span>Metodo de pagamento</span>
                <span className="text-xs text-zinc-500">{paymentLabel}</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                <span>Plano atual</span>
                <span className="font-semibold text-zinc-900">
                  {currentPlan?.name ?? "Sem plano"}
                </span>
              </div>
            </div>
          </div>

          <div className="surface-card animate-float-in p-6">
            <h3 className="text-lg font-semibold">Status da conta</h3>
            <p className="mt-2 text-sm text-zinc-600">
              {summary?.subscription?.status === "active"
                ? "Tudo em dia, sem pagamentos pendentes."
                : "Sem assinatura ativa ou aguardando pagamento."}
            </p>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3">
                <span className="font-medium text-sky-800">
                  {summary?.subscription?.status === "active"
                    ? "Conta ativa"
                    : "Requer acao"}
                </span>
                <span className="text-xs text-sky-700">
                  {summary?.subscription?.status === "active"
                    ? "Renovacao automatica"
                    : "Atualize o pagamento"}
                </span>
              </div>
              <Button className="rounded-full">Gerar recibo</Button>
            </div>
          </div>
        </section>

        <section className="surface-card animate-float-in p-6">
          <h3 className="text-lg font-semibold">Faturas recentes</h3>
          <div className="mt-4 grid gap-3 text-sm">
            {summary?.invoices?.length ? (
              summary.invoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex flex-col gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-3 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="font-semibold text-zinc-800">
                      {invoice.number ?? invoice.id}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatDate(invoice.periodStart)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium">
                      {formatCurrency(
                        (invoice.amountPaid || invoice.amountDue || 0) / 100
                      )}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        invoice.status === "paid"
                          ? "bg-sky-100 text-sky-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {invoice.status ?? "pendente"}
                    </span>
                    <Button
                      variant="outline"
                      className="rounded-full text-xs"
                      asChild
                      disabled={!invoice.hostedInvoiceUrl}
                    >
                      <a
                        href={invoice.hostedInvoiceUrl ?? "#"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Baixar
                      </a>
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-zinc-500">
                Nenhuma fatura encontrada.
              </p>
            )}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-3 min-w-0">
          {plans.map((plan) => (
            <div key={plan.name} className="surface-card animate-float-in p-6">
              <h3 className="text-lg font-semibold">{plan.name}</h3>
              <p className="mt-2 text-2xl font-semibold text-zinc-900">
                {formatCurrency(plan.amount)} / mes
              </p>
              <ul className="mt-4 flex flex-col gap-2 text-sm text-zinc-600">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-sky-300" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-4 w-full rounded-full"
                variant={plan.priceId === selectedPlanId ? "default" : "outline"}
                onClick={() => setSelectedPlanId(plan.priceId)}
              >
                {plan.priceId === selectedPlanId
                  ? "Plano selecionado"
                  : `Escolher ${plan.name}`}
              </Button>
            </div>
          ))}
        </section>

        <section className="surface-card animate-float-in p-6">
          <h3 className="text-lg font-semibold">Pagamento</h3>
          <p className="mt-2 text-sm text-zinc-600">
            Salve o cartao e confirme a assinatura do plano selecionado.
          </p>
          {selectedPlan?.amount === 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-sm text-zinc-600">
                Plano gratuito. Nao e necessario cadastrar cartao.
              </p>
              <Button
                className="rounded-full"
                onClick={() => void handleFreePlan()}
                disabled={isSubmittingFreePlan}
              >
                {isSubmittingFreePlan
                  ? "Ativando..."
                  : "Ativar plano gratuito"}
              </Button>
            </div>
          ) : stripePromise && clientSecret ? (
            <Elements
              key={clientSecret}
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: { theme: "stripe" },
              }}
            >
              <BillingForm
                priceId={selectedPlanId}
                onCompleted={async () => {
                  await refreshSummary();
                  await refreshSetupIntent();
                }}
              />
            </Elements>
          ) : (
            <p className="mt-4 text-sm text-zinc-500">
              {isLoadingSetup
                ? "Preparando pagamento..."
                : "Configure a chave publica da Stripe para continuar."}
            </p>
          )}
        </section>
    </div>
  );
}
