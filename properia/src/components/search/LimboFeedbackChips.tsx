"use client";

import { useMemo, useState } from "react";
import {
  Coins,
  Home,
  LineChart,
  MapPin,
  ShieldCheck,
  Train,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

type LimboFeedbackChipsProps = {
  queryText: string;
  intentOptions: string[];
  suggestedIntents?: string[];
  onSubmit: (selectedIntents: string[]) => Promise<void> | void;
  onSkip: () => void;
};

const labelMap: Record<string, string> = {
  bom_para_familia: "Bom para família",
  perto_de_transportes: "Perto de transportes",
  zona_tranquila: "Zona tranquila",
  boa_valorizacao: "Boa valorização",
  centro_movimentado: "Centro movimentado",
  custo_beneficio: "Bom custo-benefício",
};

const iconMap: Record<string, JSX.Element> = {
  bom_para_familia: <Users className="h-3.5 w-3.5" />,
  perto_de_transportes: <Train className="h-3.5 w-3.5" />,
  zona_tranquila: <ShieldCheck className="h-3.5 w-3.5" />,
  boa_valorizacao: <LineChart className="h-3.5 w-3.5" />,
  centro_movimentado: <MapPin className="h-3.5 w-3.5" />,
  custo_beneficio: <Coins className="h-3.5 w-3.5" />,
};

const STEP_GROUPS = [
  {
    id: "profile",
    title: "Perfil da zona",
    description: "O que mais define o seu “bom lugar para morar”?",
    options: ["bom_para_familia", "zona_tranquila", "centro_movimentado"] as const,
  },
  {
    id: "priorities",
    title: "Prioridades",
    description: "O que deve pesar mais na escolha?",
    options: ["perto_de_transportes", "custo_beneficio", "boa_valorizacao"] as const,
  },
] as const;

export function LimboFeedbackChips({
  queryText,
  intentOptions,
  suggestedIntents = [],
  onSubmit,
  onSkip,
}: LimboFeedbackChipsProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const options = useMemo(() => {
    const baseOptions = STEP_GROUPS.flatMap((group) => group.options);
    const ordered = [...suggestedIntents, ...intentOptions, ...baseOptions];
    return Array.from(new Set(ordered)).filter((option) =>
      baseOptions.includes(option as (typeof baseOptions)[number])
    );
  }, [intentOptions, suggestedIntents]);

  const resolveGroupOptions = (groupId: string, base: string[]) => {
    if (groupId !== "priorities" || selected.length === 0) return base;
    const next = new Set<string>();
    if (selected.includes("bom_para_familia")) {
      next.add("perto_de_transportes");
      next.add("custo_beneficio");
    }
    if (selected.includes("zona_tranquila")) {
      next.add("perto_de_transportes");
      next.add("custo_beneficio");
    }
    if (selected.includes("centro_movimentado")) {
      next.add("perto_de_transportes");
      next.add("boa_valorizacao");
    }
    const filtered = base.filter((option) => next.has(option));
    return filtered.length ? filtered : base;
  };

  const availableGroups = STEP_GROUPS.map((group) => ({
    ...group,
    options: resolveGroupOptions(
      group.id,
      group.options.filter((option) => options.includes(option))
    ),
  })).filter((group) => group.options.length > 0);

  const currentGroup = availableGroups[stepIndex];

  const toggle = (value: string) => {
    setSelected((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const handleSubmit = async () => {
    if (!selected.length) return;
    setSubmitting(true);
    try {
      await onSubmit(selected);
    } finally {
      setSubmitting(false);
    }
  };

  if (!queryText.trim()) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Para refinar a sua busca
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {currentGroup?.title ?? "Preferências"}
          </p>
          {currentGroup?.description ? (
            <p className="mt-1 text-xs text-slate-500">
              {currentGroup.description}
            </p>
          ) : null}
        </div>
        <div className="text-xs font-semibold text-slate-500">
          {availableGroups.length ? `${stepIndex + 1}/${availableGroups.length}` : "1/1"}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {(currentGroup?.options ?? options).map((option) => {
          const isActive = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition",
                isActive
                  ? "border-sky-200 bg-sky-50 text-sky-700"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
              )}
              onClick={() => toggle(option)}
            >
              {iconMap[option] ?? null}
              {labelMap[option] ?? option}
            </button>
          );
        })}
      </div>
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
          onClick={onSkip}
          disabled={submitting}
        >
          Ignorar
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 disabled:opacity-60"
            onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
            disabled={stepIndex === 0}
          >
            Voltar
          </button>
          {stepIndex < availableGroups.length - 1 ? (
            <button
              type="button"
              className="rounded-full bg-sky-700 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-800"
              onClick={() =>
                setStepIndex((current) =>
                  Math.min(availableGroups.length - 1, current + 1)
                )
              }
            >
              Próximo
            </button>
          ) : (
            <button
              type="button"
              className="rounded-full bg-sky-700 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
              onClick={handleSubmit}
              disabled={!selected.length || submitting}
            >
              Enviar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
