"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

type FinancingCalculatorProps = {
  price: number;
};

export function FinancingCalculator({ price }: FinancingCalculatorProps) {
  const [downPayment, setDownPayment] = useState(Math.round(price * 0.2));
  const [interestRate, setInterestRate] = useState(3.5);
  const [years, setYears] = useState(30);
  const [insurance, setInsurance] = useState(45);
  const [taxes, setTaxes] = useState(28);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [leadStatus, setLeadStatus] = useState<"idle" | "submitting" | "sent">(
    "idle"
  );
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadIncome, setLeadIncome] = useState("");
  const [leadDownPayment, setLeadDownPayment] = useState("");
  const [leadYears, setLeadYears] = useState(String(years));
  const [leadConsent, setLeadConsent] = useState(false);

  const formatCurrencyInput = (value: number | string) => {
    const numeric = typeof value === "number" ? value : Number(String(value).replace(/\D/g, ""));
    if (!Number.isFinite(numeric)) return "";
    return new Intl.NumberFormat("pt-PT").format(numeric);
  };

  const parseCurrencyInput = (value: string) => {
    const digits = value.replace(/\D/g, "");
    return digits ? Number(digits) : 0;
  };

  const formatPhonePt = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (!digits) return "+351 ";
    const withDdi = digits.startsWith("351") ? digits : `351${digits}`;
    const base = withDdi.slice(0, 12);
    const national = base.slice(3);
    const part1 = national.slice(0, 3);
    const part2 = national.slice(3, 6);
    const part3 = national.slice(6, 9);
    return `+351 ${part1}${part2 ? " " + part2 : ""}${part3 ? " " + part3 : ""}`;
  };

  const { monthly, loanAmount, totalWithExtras, totalInterest, totalCost } =
    useMemo(() => {
    const principal = Math.max(price - downPayment, 0);
    const monthlyRate = interestRate / 100 / 12;
    const months = Math.max(years * 12, 1);

    if (monthlyRate === 0) {
      const payment = principal / months;
      const extrasTotal = (insurance + taxes) * months;
      return {
        loanAmount: principal,
        monthly: payment,
        totalWithExtras: payment + insurance + taxes,
        totalInterest: payment * months - principal,
        totalCost: payment * months + extrasTotal,
      };
    }

    const factor = Math.pow(1 + monthlyRate, months);
    const payment = principal * ((monthlyRate * factor) / (factor - 1));
    const extrasTotal = (insurance + taxes) * months;

    return {
      loanAmount: principal,
      monthly: payment,
      totalWithExtras: payment + insurance + taxes,
      totalInterest: payment * months - principal,
      totalCost: payment * months + extrasTotal,
    };
  }, [downPayment, interestRate, price, years, insurance, taxes]);

  const handleLeadSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setLeadError(null);
    if (!leadConsent) {
      setLeadError("Confirme o consentimento para enviar a simulação.");
      return;
    }
    if (!leadName || !leadEmail || !leadPhone) {
      setLeadError("Preencha nome, email e telefone.");
      return;
    }
    setLeadStatus("submitting");
    await new Promise((resolve) => setTimeout(resolve, 800));
    setLeadStatus("sent");
  };

  return (
    <div className="surface-card p-6">
      <h3 className="text-lg font-semibold">Simulacao de financiamento</h3>
      <p className="mt-2 text-sm text-zinc-600">
        Estime a prestacao mensal com base nos dados abaixo.
      </p>
      <div className="mt-4 flex flex-col gap-4 text-sm">
        <label className="flex flex-col gap-2">
          Valor do imóvel
          <input
            className="h-10 rounded-xl border border-sky-100 bg-sky-50/50 px-3 text-sm"
            value={price.toLocaleString("pt-PT", {
              style: "currency",
              currency: "EUR",
              maximumFractionDigits: 0,
            })}
            readOnly
          />
        </label>
        <label className="flex flex-col gap-2">
          Entrada (EUR)
          <input
            className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
            value={formatCurrencyInput(downPayment)}
            onChange={(event) => setDownPayment(parseCurrencyInput(event.target.value))}
            inputMode="numeric"
            placeholder="Ex.: 20 000"
          />
        </label>
        <label className="flex flex-col gap-2">
          Taxa de juro (anual %)
          <input
            className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
            type="number"
            step="0.1"
            min={0}
            value={interestRate}
            onChange={(event) => setInterestRate(Number(event.target.value))}
          />
        </label>
        <label className="flex flex-col gap-2">
          Prazo (anos)
          <input
            className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
            type="number"
            min={1}
            max={40}
            value={years}
            onChange={(event) => setYears(Number(event.target.value))}
          />
        </label>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="flex flex-col gap-2">
            Seguro (mensal)
            <input
              className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
              type="number"
              min={0}
              value={insurance}
              onChange={(event) => setInsurance(Number(event.target.value))}
            />
          </label>
          <label className="flex flex-col gap-2">
            Impostos (mensal)
            <input
              className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
              type="number"
              min={0}
              value={taxes}
              onChange={(event) => setTaxes(Number(event.target.value))}
            />
          </label>
        </div>
        <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
            Estimativa mensal
          </p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">
            {monthly.toLocaleString("pt-PT", {
              style: "currency",
              currency: "EUR",
              maximumFractionDigits: 0,
            })}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Total com extras:{" "}
            {totalWithExtras.toLocaleString("pt-PT", {
              style: "currency",
              currency: "EUR",
              maximumFractionDigits: 0,
            })}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Montante financiado:{" "}
            {loanAmount.toLocaleString("pt-PT", {
              style: "currency",
              currency: "EUR",
              maximumFractionDigits: 0,
            })}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Total de juros:{" "}
            {totalInterest.toLocaleString("pt-PT", {
              style: "currency",
              currency: "EUR",
              maximumFractionDigits: 0,
            })}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Total pago (com extras):{" "}
            {totalCost.toLocaleString("pt-PT", {
              style: "currency",
              currency: "EUR",
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <div className="rounded-2xl border border-sky-100 bg-white p-4">
          <h4 className="text-sm font-semibold text-zinc-900">
            Receba propostas de bancos parceiros
          </h4>
          <p className="mt-2 text-xs text-zinc-500">
            Enviamos os seus dados para até 3 bancos e recebe propostas reais.
          </p>
          {!isLeadModalOpen ? (
            <Button
              className="mt-3 w-full rounded-full"
              onClick={() => setIsLeadModalOpen(true)}
            >
              Quero propostas dos bancos
            </Button>
          ) : null}
        </div>
      </div>
      {isLeadModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-lg font-semibold text-zinc-900">
                  Propostas de bancos parceiros
                </h4>
                <p className="mt-1 text-xs text-zinc-500">
                  Vamos enviar os seus dados para até 3 bancos.
                </p>
              </div>
              <Button
                variant="outline"
                className="rounded-full text-xs"
                onClick={() => {
                  setIsLeadModalOpen(false);
                  setLeadConsent(false);
                  setLeadError(null);
                }}
              >
                Fechar
              </Button>
            </div>
            {leadStatus === "sent" ? (
              <div className="mt-4 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-xs text-sky-700">
                Pedido enviado. Em breve um consultor entrará em contacto.
              </div>
            ) : (
              <form className="mt-4 flex flex-col gap-2" onSubmit={handleLeadSubmit}>
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-xs"
                  placeholder="Nome"
                  value={leadName}
                  onChange={(event) => setLeadName(event.target.value)}
                />
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-xs"
                  placeholder="Email"
                  type="email"
                  value={leadEmail}
                  onChange={(event) => setLeadEmail(event.target.value)}
                />
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-xs"
                  placeholder="Telefone (+351 9xx xxx xxx)"
                  value={leadPhone}
                  onChange={(event) => setLeadPhone(formatPhonePt(event.target.value))}
                  inputMode="tel"
                />
                <div className="grid gap-2 md:grid-cols-2">
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-xs"
                    placeholder="Renda mensal (EUR)"
                    value={leadIncome}
                    onChange={(event) => setLeadIncome(event.target.value)}
                  />
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-xs"
                    placeholder="Entrada (EUR)"
                    value={leadDownPayment}
                    onChange={(event) => setLeadDownPayment(event.target.value)}
                  />
                </div>
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-xs"
                  placeholder="Prazo (anos)"
                  value={leadYears}
                  onChange={(event) => setLeadYears(event.target.value)}
                />
                <label className="mt-1 flex items-start gap-2 text-[11px] text-zinc-500">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-zinc-300"
                    checked={leadConsent}
                    onChange={(event) => setLeadConsent(event.target.checked)}
                    required
                  />
                  <span>
                    Autorizo o tratamento dos meus dados para simulação de
                    financiamento e contacto relativo a esta simulação.
                  </span>
                </label>
                {leadError ? (
                  <p className="text-[11px] text-rose-600">{leadError}</p>
                ) : null}
                <div className="mt-2 flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => setIsLeadModalOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    className="rounded-full"
                    disabled={leadStatus === "submitting"}
                  >
                    {leadStatus === "submitting"
                      ? "Enviando..."
                      : "Receber propostas"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
