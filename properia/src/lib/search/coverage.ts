import type { PromptIntent, Intent } from "./promptIntent";

export type Coverage = {
  matched: Array<{ key: string; label: string }>;
  missing: Array<{ key: string; label: string; reason: "not_available" | "not_matched" }>;
  matchLevel: "strong" | "partial" | "explore";
  matchScore: number;
  chipsPositive: Array<{ label: string }>;
  chipsNeutral: Array<{ label: string }>;
  // Opcional: chips informativos (não-confirmatórios) baseados em contrapontos do listing
  chipsWarning?: Array<{ label: string }>;
};

const displayLabel = (intent: Intent) => intent.label;

export const parseListingEmbeddingTags = (aiEmbeddingText: string): Set<string> => {
  const tags = aiEmbeddingText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes(":") && !line.includes(": "));

  const allowedPrefixes = ["intenção:", "vibe:", "sinonimo:", "contraponto:"];
  const filtered = tags.filter((line) =>
    allowedPrefixes.some((prefix) => line.startsWith(prefix))
  );

  // normaliza para lowercase para match consistente
  return new Set(filtered.map((line) => line.toLowerCase()));
};

const isNotAvailableIntent = (key: string) => key === "silencio";

const isIntentCheckable = (
  key: string,
  hasPrefix: (prefix: string) => boolean,
  hasTag: (tag: string) => boolean
) => {
  switch (key) {
    case "perto_do_metro":
      return hasPrefix("intenção:perto_do_metro_");

    case "perto_de_transportes":
      return hasPrefix("intenção:transporte_publico_") || hasTag("sinonimo:perto_de_transportes");

    case "vida_a_pe":
      return hasPrefix("intenção:vida_a_pe_");

    case "zona_calma":
    case "zona_animada":
      return hasPrefix("vibe:");

    case "restaurantes_cafes":
      return hasPrefix("intenção:restaurantes_cafes_");

    case "vida_noturna":
      return hasPrefix("intenção:vida_noturna_");

    case "parques_verde":
      return hasPrefix("intenção:parques_verde_");

    case "escolas_familia":
      return hasPrefix("intenção:escolas_familia_");

    case "universidade_estudante":
      return hasPrefix("intenção:universidade_estudante_");

    case "saude_conveniencia":
      return hasPrefix("intenção:saude_conveniencia_") || hasPrefix("intenção:servicos_essenciais_");

    case "compras_shopping":
      return hasPrefix("intenção:compras_shopping_");

    case "cultura_lazer":
      return hasPrefix("intenção:cultura_lazer_");

    case "ruido_trafego":
      return (
        hasTag("contraponto:possivel_ruido_trafego") ||
        hasTag("contraponto:possivel_trafego_intenso")
      );

    case "silencio":
      return false;

    default:
      return false;
  }
};

const matchIntent = (
  key: string,
  tags: Set<string>,
  tagsArr: string[],
  hasPrefix: (prefix: string) => boolean,
  hasTag: (tag: string) => boolean
) => {
  switch (key) {
    case "perto_do_metro":
      return hasPrefix("intenção:perto_do_metro_");

    case "perto_de_transportes":
      return hasPrefix("intenção:transporte_publico_") || hasTag("sinonimo:perto_de_transportes");

    case "vida_a_pe":
      return hasPrefix("intenção:vida_a_pe_");

    case "zona_calma":
      return (
        hasTag("vibe:residencial_calma") ||
        hasTag("sinonimo:zona_calma") ||
        hasTag("sinonimo:bairro_tranquilo") ||
        hasTag("sinonimo:ambiente_residencial") ||
        hasTag("sinonimo:menos_movimento")
      );

    case "zona_animada":
      return hasTag("vibe:urbana_animada") || hasTag("sinonimo:zona_animada");

    case "restaurantes_cafes":
      return hasPrefix("intenção:restaurantes_cafes_");

    case "vida_noturna":
      return hasPrefix("intenção:vida_noturna_");

    case "parques_verde":
      return hasPrefix("intenção:parques_verde_");

    case "escolas_familia":
      return hasPrefix("intenção:escolas_familia_");

    case "universidade_estudante":
      return hasPrefix("intenção:universidade_estudante_");

    case "saude_conveniencia":
      return hasPrefix("intenção:saude_conveniencia_") || hasPrefix("intenção:servicos_essenciais_");

    case "compras_shopping":
      return hasPrefix("intenção:compras_shopping_");

    case "cultura_lazer":
      return hasPrefix("intenção:cultura_lazer_");

    case "ruido_trafego":
      return (
        hasTag("contraponto:possivel_ruido_trafego") ||
        hasTag("contraponto:possivel_trafego_intenso")
      );

    case "silencio":
      // sempre não-confirmável com POIs
      return false;

    default:
      return false;
  }
};

export const computeCoverage = (promptIntent: PromptIntent, tags: Set<string>): Coverage => {
  const matched: Array<{ key: string; label: string }> = [];
  const missing: Array<{ key: string; label: string; reason: "not_available" | "not_matched" }> = [];

  // ✅ otimização: materializa array uma vez
  const tagsArr = Array.from(tags);

  const hasPrefix = (prefix: string) => tagsArr.some((tag) => tag.startsWith(prefix));
  const hasTag = (tag: string) => tags.has(tag.toLowerCase());

  const confirmable = promptIntent.intentions.filter((intent) => !isNotAvailableIntent(intent.key));
  const confirmableCount = confirmable.length;

  for (const intent of promptIntent.intentions) {
    if (isNotAvailableIntent(intent.key)) {
      missing.push({ key: intent.key, label: displayLabel(intent), reason: "not_available" });
      continue;
    }

    if (matchIntent(intent.key, tags, tagsArr, hasPrefix, hasTag)) {
      matched.push({ key: intent.key, label: displayLabel(intent) });
    } else {
      const checkable = isIntentCheckable(intent.key, hasPrefix, hasTag);
      missing.push({
        key: intent.key,
        label: displayLabel(intent),
        reason: checkable ? "not_matched" : "not_available",
      });
    }
  }

  const matchedConfirmable = matched.length; // matched nunca inclui não-confirmáveis
  const matchScore = confirmableCount === 0 ? 0 : matchedConfirmable / confirmableCount;
  const matchLevel = matchScore >= 0.75 ? "strong" : matchScore >= 0.35 ? "partial" : "explore";

  const chipsPositive = matched.map((item) => ({ label: `✔️ ${item.label}` }));

  const chipsNeutral = missing
    .filter((item) => item.reason === "not_available")
    .map((item) => ({ label: `❕ ${item.label} não confirmado` }));

  // Opcional (não-confirmatório): sinaliza contrapontos do listing quando existem
  const chipsWarning: Array<{ label: string }> = [];
  if (hasTag("contraponto:possivel_ruido_trafego")) {
    chipsWarning.push({ label: "⚠️ Pode haver ruído de tráfego" });
  }
  if (hasTag("contraponto:possivel_movimento")) {
    chipsWarning.push({ label: "⚠️ Pode haver mais movimento na zona" });
  }
  if (hasTag("contraponto:menos_vida_noturna")) {
    chipsWarning.push({ label: "ℹ️ Menor oferta de vida noturna" });
  }

  const out: Coverage = {
    matched,
    missing,
    matchLevel,
    matchScore,
    chipsPositive,
    chipsNeutral,
  };

  if (chipsWarning.length) out.chipsWarning = chipsWarning;

  return out;
};
