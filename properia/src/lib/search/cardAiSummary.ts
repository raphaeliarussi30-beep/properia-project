export type CardAiRule = {
  type?: "MUST" | "SHOULD" | "AVOID" | string;
  target?: string | null;
  featureKey?: string | null;
  operator?: "lte" | "gte" | "eq" | string | null;
  value?: number | boolean | string | null;
  weight?: number | null;
};

export type CardAiParsedInput = {
  lifestyleIntents?: Record<string, number>;
  propertyIntents?: Record<string, number>;
  must?: CardAiRule[];
  should?: CardAiRule[];
  avoid?: CardAiRule[];
  requiredPropertyFeatures?: string[];
  preferredPropertyFeatures?: string[];
  avoidedPropertyFeatures?: string[];
};

export type CardAiListingContext = {
  distances?: Record<string, number>;
  counts?: Record<string, number>;
  flags?: Record<string, boolean>;
  matchPercent?: number;
  rankPercentile?: number;
};

export type CardAiSummary = {
  headline: string;
  bullets: string[];
  insight?: string;
  warning?: string;
  chips: string[];
};

export type CardAiDetails = {
  metMust: string[];
  metShould: string[];
  avoidStatus: string[];
  attention: string[];
};

type MainProfile =
  | "QUIET"
  | "NIGHTLIFE"
  | "FAMILY"
  | "WALKABLE"
  | "GREEN"
  | "CENTRAL"
  | "BALANCED";

const FRIENDLY_LABEL_BY_FEATURE_KEY: Record<string, string> = {
  TRANSPORT_METRO_MIN_M: "Metro",
  TRANSPORT_STATION_MIN_M: "Estação",
  HEALTH_PHARMACY_MIN_M: "Farmácia",
  HEALTH_HOSPITAL_MIN_M: "Hospital",
  EDUCATION_SCHOOL_MIN_M: "Escola",
  EDUCATION_CHILDCARE_MIN_M: "Creche",
  LEISURE_PARK_COUNT_1000M: "Parques",
  LEISURE_PARK_MIN_M: "Parque",
  ROAD_MOTORWAY_LINK_MIN_M: "Autoestrada",
  AMENITY_PARKING_MIN_M: "Estacionamento",
  FOOD_BAR_MIN_M: "Bares",
  FOOD_NIGHTCLUB_MIN_M: "Discotecas",
  SHOP_SUPERMARKET_MIN_M: "Supermercado",
  BEACH_MIN_M: "Praia",
  TOURISM_SPOTS_COUNT_1500M: "Turismo",
  LISTING_HAS_VARANDA: "Varanda",
  LISTING_HAS_ELEVADOR: "Elevador",
  LISTING_HAS_GARAGEM: "Garagem",
  LISTING_HAS_PISCINA: "Piscina",
  LISTING_IS_MOBILADO: "Mobilado",
  LISTING_HAS_VISTA_MAR: "Vista mar",
};

const PROPERTY_FEATURE_LABELS: Record<string, string> = {
  VARANDA: "Varanda",
  TERRACO: "Terraço",
  ELEVADOR: "Tem elevador",
  GARAGEM: "Com garagem",
  MOBILADO: "Mobilado",
  VISTA_MAR: "Vista mar",
  PISCINA: "Piscina",
};

const HARD_FILTER_BLOCKLIST = [
  "PRICE",
  "ROOM",
  "CITY",
  "LOCATION",
  "OFFER",
  "RADIUS",
  "PROPERTY_TYPE",
];

type Candidate = {
  text: string;
  importance: number;
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const upper = (value: string) => normalize(value).toUpperCase();

const isHardFilterLike = (value?: string | null) => {
  const key = upper(String(value ?? ""));
  if (!key) return false;
  return HARD_FILTER_BLOCKLIST.some((term) => key.includes(term));
};

const toNum = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const formatDistance = (meters?: number) => {
  if (typeof meters !== "number" || !Number.isFinite(meters)) return "por perto";
  if (meters < 1000) return `a ${Math.round(meters)}m`;
  const km = Math.round((meters / 1000) * 10) / 10;
  return `a ${km.toFixed(1).replace(".", ",")}km`;
};

const featureToFlagKey = (feature: string) => {
  const key = upper(feature);
  if (key === "MOBILADO") return "LISTING_IS_MOBILADO";
  return `LISTING_HAS_${key}`;
};

const evaluateRule = (rule: CardAiRule, listing: CardAiListingContext): boolean => {
  const operator = normalize(String(rule.operator ?? ""));
  const key = upper(String(rule.featureKey ?? ""));
  if (!key || !operator) return false;

  if (operator === "eq") {
    const expected = Boolean(rule.value);
    const actual = Boolean(listing.flags?.[key]);
    return expected === actual;
  }

  const expected = toNum(rule.value);
  if (expected === null) return false;

  if (key.includes("_MIN_M")) {
    const actual = listing.distances?.[key];
    if (typeof actual !== "number") {
      // Sem distância disponível:
      // - gte: considera satisfeito (POI não identificado próximo, logo "longe")
      // - lte: considera não satisfeito (sem evidência de proximidade)
      if (operator === "gte") return true;
      if (operator === "lte") return false;
      return false;
    }
    if (operator === "lte") return actual <= expected;
    if (operator === "gte") return actual >= expected;
    return false;
  }

  if (key.includes("_COUNT_")) {
    const actual = listing.counts?.[key];
    if (typeof actual !== "number") return false;
    if (operator === "gte") return actual >= expected;
    if (operator === "lte") return actual <= expected;
    return false;
  }

  return false;
};

const ruleLabel = (rule: CardAiRule, listing: CardAiListingContext) => {
  const key = upper(String(rule.featureKey ?? ""));
  const target = normalize(String(rule.target ?? ""));
  const friendly = FRIENDLY_LABEL_BY_FEATURE_KEY[key] ?? (target ? target : key);
  const distance = listing.distances?.[key];
  const count = listing.counts?.[key];

  if (key.includes("_COUNT_")) {
    const radiusMatch = key.match(/_COUNT_(\d+)M$/);
    const radius = radiusMatch ? Number(radiusMatch[1]) : 1000;
    const km = radius >= 1000 ? `${radius / 1000}km` : `${radius}m`;
    return `${count ?? 0} ${friendly.toLowerCase()} em ${km}`;
  }

  if (key.includes("_MIN_M")) return `${friendly} ${formatDistance(distance)}`;
  if (key.startsWith("LISTING_HAS_") || key === "LISTING_IS_MOBILADO") {
    if (friendly === "Garagem") return "Com garagem";
    if (friendly === "Elevador") return "Tem elevador";
    return friendly;
  }
  return friendly;
};

const short = (text: string) => {
  const value = text.trim();
  if (value.length <= 42) return value;
  return `${value.slice(0, 39).trimEnd()}...`;
};

const selectMainLifestyleProfile = (parsed: CardAiParsedInput): MainProfile => {
  const lifestyle = parsed.lifestyleIntents ?? {};
  if ((lifestyle.QUIET ?? 0) >= 0.7) return "QUIET";
  if ((lifestyle.NIGHTLIFE ?? 0) >= 0.7) return "NIGHTLIFE";
  if ((lifestyle.FAMILY ?? 0) >= 0.7) return "FAMILY";
  if ((lifestyle.WALKABLE ?? 0) >= 0.7) return "WALKABLE";
  if ((lifestyle.GREEN ?? 0) >= 0.7) return "GREEN";
  if ((lifestyle.CENTRAL ?? 0) >= 0.7) return "CENTRAL";
  return "BALANCED";
};

const profileHeaderByType: Record<MainProfile, string> = {
  QUIET: "Alinhado ao seu perfil tranquilo",
  NIGHTLIFE: "Combina com seu perfil mais animado",
  FAMILY: "Ideal para seu perfil familiar",
  WALKABLE: "Perfeito para um estilo de vida prático",
  GREEN: "Conectado ao seu estilo de vida ao ar livre",
  CENTRAL: "Localização central e conveniente",
  BALANCED: "Alinhado ao seu perfil",
};

const profileHighlightByType: Record<MainProfile, string> = {
  QUIET: "Zona tranquila e pouco movimento noturno",
  NIGHTLIFE: "Região com vida noturna ativa",
  FAMILY: "Ambiente adequado para famílias",
  WALKABLE: "Tudo ao seu alcance a pé",
  GREEN: "Contato com áreas verdes",
  CENTRAL: "Localização central e conveniente",
  BALANCED: "Boa combinação geral",
};

export const getCardProfileContext = (parsed: CardAiParsedInput) => {
  const profile = selectMainLifestyleProfile(parsed);
  return {
    profile,
    header: profileHeaderByType[profile],
    highlight: profileHighlightByType[profile],
  };
};

const isNightlifeDistanceRule = (rule: CardAiRule) => {
  const key = upper(String(rule.featureKey ?? ""));
  return key === "FOOD_BAR_MIN_M" || key === "FOOD_NIGHTCLUB_MIN_M";
};

const hasLifestyleIntent = (
  parsed: CardAiParsedInput,
  key: "QUIET" | "NIGHTLIFE",
  min = 0.45
) => (parsed.lifestyleIntents?.[key] ?? 0) >= min;

const getNightlifePositiveText = (rule: CardAiRule, parsed: CardAiParsedInput) => {
  if (!isNightlifeDistanceRule(rule)) return null;
  const operator = normalize(String(rule.operator ?? ""));
  const isQuiet = hasLifestyleIntent(parsed, "QUIET");
  const isNightlife = hasLifestyleIntent(parsed, "NIGHTLIFE");

  if (operator === "gte" && isQuiet) {
    return "Zona mais tranquila (bares mais afastados).";
  }
  if (operator === "lte" && isNightlife) {
    return "Boa oferta de bares por perto.";
  }

  // Sem intent explícito: descrição neutra.
  if (operator === "gte") return "Bares/discotecas mais afastados.";
  if (operator === "lte") return "Bares/discotecas por perto.";
  return null;
};

const getNightlifeWarningText = (rule: CardAiRule, parsed: CardAiParsedInput) => {
  if (!isNightlifeDistanceRule(rule)) return null;
  const operator = normalize(String(rule.operator ?? ""));
  const isQuiet = hasLifestyleIntent(parsed, "QUIET");
  const isNightlife = hasLifestyleIntent(parsed, "NIGHTLIFE");

  if (operator === "gte" && isQuiet) {
    return "⚠ Pode haver algum movimento noturno por bares próximos.";
  }
  if (operator === "lte" && isNightlife) {
    return "⚠ Menos opções de vida noturna por perto.";
  }

  // Sem intent explícito: texto neutro, sem inferir preferência.
  if (operator === "gte") return "⚠ Distância maior de bares/discotecas.";
  if (operator === "lte") return "⚠ Distância menor de bares/discotecas.";
  return null;
};

const formatShouldDetailLabel = (
  rule: CardAiRule,
  parsed: CardAiParsedInput,
  listing: CardAiListingContext
) => {
  const key = upper(String(rule.featureKey ?? ""));
  const operator = normalize(String(rule.operator ?? ""));
  const isNightlifeRule = key === "FOOD_BAR_MIN_M" || key === "FOOD_NIGHTCLUB_MIN_M";
  if (!isNightlifeRule) return ruleLabel(rule, listing);

  const friendly = FRIENDLY_LABEL_BY_FEATURE_KEY[key] ?? key;
  const lower = friendly.toLowerCase();
  const distance = listing.distances?.[key];
  const isQuiet = hasLifestyleIntent(parsed, "QUIET");

  if (operator === "gte") {
    if (key === "FOOD_BAR_MIN_M") {
      return typeof distance === "number"
        ? "Ambiente calmo à noite"
        : "Ambiente calmo à noite";
    }
    if (key === "FOOD_NIGHTCLUB_MIN_M") {
      return typeof distance === "number"
        ? "Sem discotecas nas imediações"
        : "Sem discotecas nas imediações";
    }
    if (isQuiet) {
      return typeof distance === "number"
        ? `Zona mais tranquila (${lower} mais afastados)`
        : `Zona mais tranquila (sem ${lower} por perto)`;
    }
    return typeof distance === "number"
      ? `${friendly} mais afastados`
      : `Sem ${lower} por perto`;
  }

  if (operator === "lte") {
    return `${friendly} por perto`;
  }

  return ruleLabel(rule, listing);
};

const formatShouldAttentionLabel = (
  rule: CardAiRule,
  parsed: CardAiParsedInput
) => {
  const key = upper(String(rule.featureKey ?? ""));
  const operator = normalize(String(rule.operator ?? ""));
  const isNightlifeRule = key === "FOOD_BAR_MIN_M" || key === "FOOD_NIGHTCLUB_MIN_M";
  if (!isNightlifeRule) return null;

  if (operator === "gte" && hasLifestyleIntent(parsed, "QUIET")) {
    return "Pode haver mais movimento à noite (bares/discotecas próximos).";
  }
  if (operator === "lte" && hasLifestyleIntent(parsed, "NIGHTLIFE")) {
    return "Menos opções de vida noturna por perto.";
  }
  return null;
};

const unique = (items: string[]) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = normalize(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const buildInsight = (parsed: CardAiParsedInput, listing: CardAiListingContext): string | undefined => {
  const profileContext = getCardProfileContext(parsed);
  if (profileContext.header) return profileContext.header;

  const lifestyle = parsed.lifestyleIntents ?? {};
  const hasIntent = (key: string, min = 0.45) => (lifestyle[key] ?? 0) >= min;

  const hasSchool =
    typeof listing.distances?.EDUCATION_SCHOOL_MIN_M === "number" ||
    typeof listing.distances?.EDUCATION_CHILDCARE_MIN_M === "number";
  const hasPark =
    typeof listing.distances?.LEISURE_PARK_MIN_M === "number" ||
    (listing.counts?.LEISURE_PARK_COUNT_1000M ?? 0) > 0;
  if (hasIntent("FAMILY") && hasSchool && hasPark) return "💡 Boa opção para família.";

  const hasWalk =
    typeof listing.distances?.SHOP_SUPERMARKET_MIN_M === "number" ||
    typeof listing.distances?.HEALTH_PHARMACY_MIN_M === "number";
  if (hasIntent("WALKABLE") && hasWalk) return "💡 Dá para resolver o dia a dia a pé.";

  const hasCar =
    typeof listing.distances?.ROAD_MOTORWAY_LINK_MIN_M === "number" ||
    typeof listing.distances?.AMENITY_PARKING_MIN_M === "number";
  if (hasIntent("CAR_FRIENDLY") && hasCar) return "💡 Boa mobilidade de carro.";

  const nightlifeAvoid = (parsed.avoid ?? []).some((rule) =>
    ["FOOD_BAR_MIN_M", "FOOD_NIGHTCLUB_MIN_M"].includes(upper(String(rule.featureKey ?? "")))
  );
  if (hasIntent("QUIET") && nightlifeAvoid) return "💡 Mais sossego à noite.";

  if (hasIntent("INVESTOR") || hasIntent("SHORT_TERM_RENTAL")) {
    return "💡 Potencial para rentabilizar.";
  }

  return undefined;
};

const buildChips = (parsed: CardAiParsedInput, insight?: string) => {
  const lifestyle = parsed.lifestyleIntents ?? {};
  const candidates: Array<{ key: string; score: number }> = [
    { key: "tranquilo", score: lifestyle.QUIET ?? 0 },
    { key: "verde", score: lifestyle.GREEN ?? 0 },
    { key: "familia", score: lifestyle.FAMILY ?? 0 },
    { key: "a pe", score: lifestyle.WALKABLE ?? 0 },
    { key: "carro facil", score: lifestyle.CAR_FRIENDLY ?? 0 },
    { key: "perto do metro", score: lifestyle.COMMUTE ?? 0 },
    { key: "sem vida noturna", score: lifestyle.QUIET ?? 0.4 },
    { key: "praia", score: lifestyle.BEACH ?? 0 },
  ];
  if (insight?.toLowerCase().includes("famil")) candidates.push({ key: "bom para familia", score: 1.1 });

  return unique(
    candidates
      .sort((a, b) => b.score - a.score)
      .filter((item) => item.score > 0.5)
      .map((item) => item.key)
  ).slice(0, 5);
};

const fromPropertyFeatures = (
  features: string[] | undefined,
  listing: CardAiListingContext,
  importance: number
) =>
  (features ?? [])
    .filter((feature) => {
      const flagKey = featureToFlagKey(feature);
      return Boolean(listing.flags?.[flagKey] || listing.flags?.[upper(feature)]);
    })
    .map((feature) => ({
      text: short(PROPERTY_FEATURE_LABELS[upper(feature)] ?? feature),
      importance,
    }));

export function buildCardAiSummary(
  parsed: CardAiParsedInput,
  listing: CardAiListingContext,
  locale: "pt-PT" | "pt-BR" = "pt-PT"
): CardAiSummary {
  const positive: Candidate[] = [];

  for (const rule of parsed.must ?? []) {
    const featureKey = upper(String(rule.featureKey ?? ""));
    if (isHardFilterLike(featureKey)) continue;
    if (evaluateRule(rule, listing)) {
      positive.push({
        text: short(ruleLabel(rule, listing)),
        importance: 100 + (rule.weight ?? 1) * 8,
      });
    }
  }

  positive.push(...fromPropertyFeatures(parsed.requiredPropertyFeatures, listing, 96));

  for (const rule of parsed.should ?? []) {
    const featureKey = upper(String(rule.featureKey ?? ""));
    if (isHardFilterLike(featureKey)) continue;
    if (evaluateRule(rule, listing)) {
      const nightlifePositive = getNightlifePositiveText(rule, parsed);
      positive.push({
        text: short(nightlifePositive ?? ruleLabel(rule, listing)),
        importance: (nightlifePositive ? 72 : 60) + (rule.weight ?? 1) * 8,
      });
    }
  }

  positive.push(...fromPropertyFeatures(parsed.preferredPropertyFeatures, listing, 55));

  const bullets = unique(
    positive.sort((a, b) => b.importance - a.importance).map((item) => item.text)
  ).slice(0, 3);

  let warning: string | undefined;

  const violatedAvoid = (parsed.avoid ?? [])
    .filter((rule) => evaluateRule(rule, listing))
    .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))[0];
  if (violatedAvoid) {
    warning = `⚠ ${short(ruleLabel(violatedAvoid, listing))}.`;
  } else {
    const unmetShould = (parsed.should ?? [])
      .filter((rule) => !evaluateRule(rule, listing))
      .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))[0];
    if (unmetShould) {
      const nightlifeWarning = getNightlifeWarningText(unmetShould, parsed);
      warning =
        nightlifeWarning ??
        `⚠ Pode ficar aquém em ${short(ruleLabel(unmetShould, listing).toLowerCase())}.`;
    }
  }

  if (!warning) {
    const violatedFeature = (parsed.avoidedPropertyFeatures ?? []).find((feature) => {
      const key = featureToFlagKey(feature);
      return Boolean(listing.flags?.[key] || listing.flags?.[upper(feature)]);
    });
    if (violatedFeature) {
      warning = `⚠ Tem ${short((PROPERTY_FEATURE_LABELS[upper(violatedFeature)] ?? violatedFeature).toLowerCase())}.`;
    }
  }

  const insight = buildInsight(parsed, listing);
  const chips = buildChips(parsed, insight);

  const headline =
    typeof listing.rankPercentile === "number" && Number.isFinite(listing.rankPercentile)
      ? `Top ${Math.max(1, Math.round(listing.rankPercentile))}% para o seu perfil`
      : `${Math.max(0, Math.min(100, Math.round(listing.matchPercent ?? 0)))}% compatível ${
          locale === "pt-BR" ? "" : ""
        }`;

  return { headline, bullets, insight, warning, chips };
}

export function buildCardAiDetails(
  parsed: CardAiParsedInput,
  listing: CardAiListingContext
): CardAiDetails {
  const profileContext = getCardProfileContext(parsed);
  const metMust = unique([
    ...(parsed.must ?? [])
      .filter((rule) => evaluateRule(rule, listing))
      .map((rule) => ruleLabel(rule, listing)),
    ...fromPropertyFeatures(parsed.requiredPropertyFeatures, listing, 0).map((item) => item.text),
  ]);

  const metShould = unique([
    profileContext.highlight,
    ...(parsed.should ?? [])
      .filter((rule) => evaluateRule(rule, listing))
      .map((rule) => formatShouldDetailLabel(rule, parsed, listing)),
    ...fromPropertyFeatures(parsed.preferredPropertyFeatures, listing, 0).map((item) => item.text),
  ]);

  const avoidStatus = unique(
    (parsed.avoid ?? []).map((rule) => {
      const violated = evaluateRule(rule, listing);
      return `${ruleLabel(rule, listing)} · ${violated ? "violado" : "ok"}`;
    })
  );

  const attention = unique([
    ...(parsed.avoid ?? [])
      .filter((rule) => evaluateRule(rule, listing))
      .map((rule) => `Atenção: ${ruleLabel(rule, listing)}`),
    ...(parsed.should ?? [])
      .filter((rule) => !evaluateRule(rule, listing))
      .slice(0, 4)
      .map((rule) => {
        const mapped = formatShouldAttentionLabel(rule, parsed);
        return mapped ? `Atenção: ${mapped}` : `Pode melhorar: ${ruleLabel(rule, listing)}`;
      }),
  ]);

  return {
    metMust: metMust.slice(0, 12),
    metShould: metShould.slice(0, 12),
    avoidStatus: avoidStatus.slice(0, 12),
    attention: (attention.length ? attention : ["Sem alerta relevante"]).slice(0, 12),
  };
}
