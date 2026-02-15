"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { useSearchParams } from "next/navigation";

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

function PaymentForm({
  priceId,
  clientSecret,
  onCompleted,
}: {
  priceId: string;
  clientSecret: string;
  onCompleted: () => Promise<void>;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setStatus("loading");
    setMessage("");

    const { error } = await stripe.confirmSetup({
      elements,
      confirmParams: {
        return_url: window.location.href,
      },
      redirect: "if_required",
    });

    if (error) {
      setMessage(error.message ?? "Erro ao confirmar pagamento.");
      setStatus("idle");
      return;
    }

    const setupIntent = await stripe.retrieveSetupIntent(clientSecret);
    const paymentMethodId =
      setupIntent.setupIntent?.status === "succeeded"
        ? setupIntent.setupIntent.payment_method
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
    <form className="mt-4" onSubmit={handleSubmit}>
      <PaymentElement />
      {message ? <p className="text-muted text-sm mt-3">{message}</p> : null}
      <button className="btn btn-primary mt-3" disabled={!stripe || status === "loading"}>
        {status === "loading" ? "Processando..." : "Confirmar pagamento"}
      </button>
    </form>
  );
}

export default function AdvertiserFinancePage() {
  const searchParams = useSearchParams();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState(plans[1]?.priceId ?? "");
  const [isSubmittingFreePlan, setIsSubmittingFreePlan] = useState(false);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [isLoadingSetup, setIsLoadingSetup] = useState(false);

  const currentPlan = useMemo(
    () =>
      plans.find((plan) => plan.priceId && plan.priceId === summary?.subscription?.priceId) ??
      null,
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
    const planParam = searchParams.get("plan")?.trim();
    if (!planParam) return;
    const match = plans.find(
      (plan) => plan.priceId === planParam || plan.name === planParam
    );
    if (match?.priceId) {
      setSelectedPlanId(match.priceId);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!selectedPlan || selectedPlan.amount === 0) {
      setClientSecret(null);
      return;
    }
    void refreshSetupIntent();
  }, [refreshSetupIntent, selectedPlan]);

  const nextChargeLabel = summary?.subscription?.currentPeriodEnd
    ? `${currentPlan ? formatCurrency(currentPlan.amount) : ""} - ${formatDate(
        summary.subscription.currentPeriodEnd
      )}`
    : "Sem assinatura ativa";

  const paymentLabel = summary?.paymentMethod?.last4
    ? `${summary.paymentMethod.brand ?? "Cartao"} •••• ${summary.paymentMethod.last4}`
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
    <div className="content-wrapper">
      <div className="content-heading d-flex align-items-center justify-content-between">
        <div>
          Financeiro
          <small>Controle de faturas e plano</small>
        </div>
        <ol className="breadcrumb mb-0">
          <li className="breadcrumb-item">
            <Link href="/anunciante/hello">Início</Link>
          </li>
          <li className="breadcrumb-item">Admin</li>
          <li className="breadcrumb-item active">Financeiro</li>
        </ol>
      </div>

      <div className="container-fluid" style={{ maxWidth: 1400 }}>
        <div className="d-flex justify-content-end mb-3">
          <button className="btn btn-outline-secondary mr-2" onClick={() => void refreshSetupIntent()}>
            Atualizar cartao
          </button>
          <button className="btn btn-primary" onClick={() => void refreshSetupIntent()}>
            Alterar plano
          </button>
        </div>

        <div className="row">
          <div className="col-lg-8">
            <div className="card card-default mb-4">
              <div className="card-header">
                <h4 className="m-0">Resumo financeiro</h4>
              </div>
              <div className="card-body">
                <div className="row">
                  <div className="col-md-4">
                    <div className="text-muted text-uppercase text-xs">Próxima cobrança</div>
                    <div className="font-weight-semibold">
                      {isLoadingSummary ? "Carregando..." : nextChargeLabel}
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="text-muted text-uppercase text-xs">Método</div>
                    <div className="text-muted">{paymentLabel}</div>
                  </div>
                  <div className="col-md-4">
                    <div className="text-muted text-uppercase text-xs">Plano atual</div>
                    <div className="font-weight-semibold">{currentPlan?.name ?? "Sem plano"}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card card-default mb-4">
              <div className="card-header">
                <h4 className="m-0">Faturas recentes</h4>
              </div>
              <div className="card-body">
                {summary?.invoices?.length ? (
                  <div className="table-responsive">
                    <table className="table table-hover">
                      <thead>
                        <tr>
                          <th>Fatura</th>
                          <th>Período</th>
                          <th>Status</th>
                          <th>Pago</th>
                          <th>Pendente</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.invoices.map((invoice) => (
                          <tr key={invoice.id}>
                            <td>{invoice.number ?? invoice.id}</td>
                            <td>{formatDate(invoice.periodStart)}</td>
                            <td>{invoice.status ?? "-"}</td>
                            <td>{formatCurrency(invoice.amountPaid, invoice.currency)}</td>
                            <td>{formatCurrency(invoice.amountDue, invoice.currency)}</td>
                            <td>
                              {invoice.hostedInvoiceUrl ? (
                                <a className="btn btn-sm btn-outline-primary" href={invoice.hostedInvoiceUrl} target="_blank">
                                  Ver
                                </a>
                              ) : (
                                "-"
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted">{isLoadingSummary ? "Carregando..." : "Sem faturas"}</p>
                )}
              </div>
            </div>

            <div className="card card-default">
              <div className="card-header">
                <h4 className="m-0">Pagamento</h4>
              </div>
              <div className="card-body">
                {isLoadingSetup ? (
                  <p className="text-muted">Carregando setup de pagamento...</p>
                ) : clientSecret && stripePromise ? (
                  <Elements stripe={stripePromise} options={{ clientSecret }}>
                    <PaymentForm
                      priceId={selectedPlan?.priceId ?? ""}
                      clientSecret={clientSecret}
                      onCompleted={refreshSummary}
                    />
                  </Elements>
                ) : (
                  <p className="text-muted">Selecione um plano pago para adicionar cartão.</p>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card card-default mb-4">
              <div className="card-header">
                <h4 className="m-0">Planos</h4>
              </div>
              <div className="card-body">
                <div className="list-group">
                  {plans.map((plan) => (
                    <button
                      key={plan.name}
                      type="button"
                      className={`list-group-item list-group-item-action ${
                        selectedPlanId === plan.priceId ? "active" : ""
                      }`}
                      onClick={() => setSelectedPlanId(plan.priceId)}
                    >
                      <div className="d-flex justify-content-between">
                        <div className="font-weight-semibold">{plan.name}</div>
                        <div>{plan.amount === 0 ? "Grátis" : formatCurrency(plan.amount)}</div>
                      </div>
                      <div className="text-muted text-sm mt-1">
                        {plan.features.join(" · ")}
                      </div>
                    </button>
                  ))}
                </div>
                <button
                  className="btn btn-primary btn-block mt-3"
                  type="button"
                  disabled={!selectedPlan || isSubmittingFreePlan}
                  onClick={() => void handleFreePlan()}
                >
                  {isSubmittingFreePlan ? "Processando..." : "Ativar plano"}
                </button>
              </div>
            </div>

            <div className="card card-default">
              <div className="card-header">
                <h4 className="m-0">Links rápidos</h4>
              </div>
              <div className="card-body">
                <div className="list-group">
                  <Link className="list-group-item list-group-item-action" href="/anunciante/insights">
                    Ver insights
                  </Link>
                  <Link className="list-group-item list-group-item-action" href="/anunciante/imoveis">
                    Ver anúncios
                  </Link>
                  <Link className="list-group-item list-group-item-action" href="/anunciante/tarefas">
                    Tarefas pendentes
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
