"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";

const plans = [
  {
    name: "Start",
    amount: 0,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_START ?? "",
    features: ["2 anúncios ativos", "Suporte básico", "Relatórios mensais"],
    highlight: false,
  },
  {
    name: "Growth",
    amount: 39,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_GROWTH ?? "",
    features: ["10 anúncios ativos", "Leads ilimitados", "Insights semanais"],
    highlight: true,
  },
  {
    name: "Prime",
    amount: 59,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRIME ?? "",
    features: ["Anúncios ilimitados", "Equipe dedicada", "Destaque premium"],
    highlight: false,
  },
];

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);

export default function AdvertiserPlansPage() {
  const router = useRouter();
  const fallbackPlan = useMemo(() => plans.find((plan) => plan.highlight) ?? plans[0], []);

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Planos
          <small>Escolha o plano ideal para publicar mais anúncios.</small>
        </div>
      </div>

      <div className="container-fluid" style={{ maxWidth: 1200 }}>
        <div className="row">
          {plans.map((plan) => (
            <div key={plan.name} className="col-xl-4 col-lg-6 mb-4">
              <div className={`card card-default h-100 ${plan.highlight ? "border border-primary" : ""}`}>
                <div className={`card-header ${plan.highlight ? "bg-primary text-white" : ""}`}>
                  <div className="d-flex align-items-center justify-content-between">
                    <h4 className="m-0">{plan.name}</h4>
                    {plan.highlight ? <span className="badge badge-light">Recomendado</span> : null}
                  </div>
                </div>
                <div className="card-body">
                  <div className="display-4 font-weight-bold mb-2">
                    {plan.amount === 0 ? "Grátis" : formatCurrency(plan.amount)}
                    {plan.amount > 0 ? <small className="text-muted">/mês</small> : null}
                  </div>
                  <p className="text-muted mb-3">
                    Ideal para {plan.amount === 0 ? "começar" : "crescer"} com anúncios profissionais.
                  </p>
                  <ul className="list-unstyled mb-4">
                    {plan.features.map((feature) => (
                      <li key={feature} className="mb-2">
                        <em className="fa fa-check text-success mr-2" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={`btn btn-${plan.highlight ? "primary" : "outline-primary"} btn-block`}
                    onClick={() =>
                      router.push(`/anunciante/financeiro?plan=${encodeURIComponent(plan.priceId || plan.name)}`)
                    }
                  >
                    Escolher {plan.name}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card card-default">
          <div className="card-body d-flex flex-column flex-lg-row align-items-start align-items-lg-center justify-content-between gap-3">
            <div>
              <h5 className="m-0">Precisa de um plano personalizado?</h5>
              <p className="text-muted mb-0">
                Fale com nosso time para criar um pacote sob medida.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() =>
                router.push(`/anunciante/financeiro?plan=${encodeURIComponent(fallbackPlan.priceId || fallbackPlan.name)}`)
              }
            >
              Falar com o suporte
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
