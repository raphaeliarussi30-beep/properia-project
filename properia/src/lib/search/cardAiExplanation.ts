type Locale = "pt-PT" | "pt-BR";

type ParserRule = {
  type?: "MUST" | "SHOULD" | "AVOID" | string;
  target?: string;
  featureKey?: string;
  operator?: "lte" | "gte" | "eq" | string;
  value?: number | boolean | string;
  weight?: number;
};

type ParsedIntent = {
  lifestyleIntents?: Record<string, number>;
  propertyIntents?: Record<string, number>;
  must?: ParserRule[];
  should?: ParserRule[];
  avoid?: ParserRule[];
  requiredPropertyFeatures?: string[];
  preferredPropertyFeatures?: string[];
  avoidedPropertyFeatures?: string[];
};

type ListingEvidence = {
  distances?: Record<string, number>;
  counts?: Record<string, number>;
  flags?: Record<string, boolean>;
  score?: { matchPercent?: number };
  matchPercent?: number;
  rankPercentile?: number;
  topPercent?: number;
};

export type CardAiExplanation = {
  headline: string;
  bullets: string[];
  insight?: string;
  warning?: string;
};

type Candidate = {
  text: string;
  importance: number;
};

const PROPERTY_FEATURE_LABELS: Record<string, string> = {
  VARANDA: "Varanda/terraço",
  TERRACO: "Varanda/terraço",
  ELEVADOR: "Tem elevador",
  GARAGEM: "Com garagem",
  MOBILADO: "Mobilado",
  VISTA_MAR: "Vista mar",
  PISCINA: "Piscina",
  SECURITY: "Condomínio com segurança",
  PET_FRIENDLY: "Aceita animais",
  NEW_OR_RENOVATED: "Como novo/renovado",
  LUXURY: "Acabamentos premium",
};

const FEATURE_RULE_TEMPLATES: Array<{
  match: RegExp;
  positive: (params: { distance?: number; count?: number; radiusMeters?: number }) => string;
  warning?: (params: { distance?: number; count?: number; radiusMeters?: number }) => string;
}> = [
  {
    match: /^BEACH_MIN_M$/,
    positive: ({ distance }) => `Praia a ${formatDistance(distance)}`,
  },
  {
    match: /^LEISURE_PARK_COUNT_(\d+)M$/,
    positive: ({ count, radiusMeters }) => `${count ?? 0} parques em ${formatRadius(radiusMeters)}`,
  },
  {
    match: /^LEISURE_PARK_MIN_M$/,
    positive: ({ distance }) => `Parque a ${formatDistance(distance)}`,
  },
  {
    match: /^HEALTH_PHARMACY_MIN_M$/,
    positive: ({ distance }) => `Farmácia a ${formatDistance(distance)}`,
  },
  {
    match: /^HEALTH_HOSPITAL_MIN_M$/,
    positive: ({ distance }) => `Hospital a ${formatDistance(distance)}`,
  },
  {
    match: /^TRANSPORT_METRO_MIN_M$/,
    positive: ({ distance }) => `Metro a ${formatDistance(distance)}`,
  },
  {
    match: /^TRANSPORT_STATION_MIN_M$/,
    positive: ({ distance }) => `Estação a ${formatDistance(distance)}`,
  },
  {
    match: /^EDUCATION_SCHOOL_MIN_M$/,
    positive: ({ distance }) => `Escola a ${formatDistance(distance)}`,
  },
  {
    match: /^EDUCATION_CHILDCARE_MIN_M$/,
    positive: ({ distance }) => `Creche a ${formatDistance(distance)}`,
  },
  {
    match: /^SHOP_SUPERMARKET_MIN_M$/,
    positive: ({ distance }) => `Supermercado a ${formatDistance(distance)}`,
  },
  {
    match: /^ROAD_MOTORWAY_LINK_MIN_M$/,
    positive: () => "Acesso rápido à autoestrada",
  },
  {
    match: /^AMENITY_PARKING_MIN_M$/,
    positive: () => "Estacionamento fácil",
  },
  {
    match: /^FOOD_BAR_MIN_M$/,
    positive: ({ distance }) => `Bares por perto (${formatDistance(distance)})`,
    warning: ({ distance }) => `Bares muito próximos (${formatDistance(distance)})`,
  },
  {
    match: /^FOOD_NIGHTCLUB_MIN_M$/,
    positive: ({ distance }) => `Vida noturna próxima (${formatDistance(distance)})`,
    warning: ({ distance }) => `Vida noturna muito próxima (${formatDistance(distance)})`,
  },
  {
    match: /^TOURISM_SPOTS_COUNT_(\d+)M$/,
    positive: ({ count, radiusMeters }) => `${count ?? 0} pontos turísticos em ${formatRadius(radiusMeters)}`,
    warning: ({ count, radiusMeters }) =>
      `Zona turística com mais movimento (${count ?? 0} em ${formatRadius(radiusMeters)})`,
  },
  {
    match: /^LISTING_HAS_VARANDA$/,
    positive: () => "Varanda/terraço",
  },
  {
    match: /^LISTING_HAS_ELEVADOR$/,
    positive: () => "Tem elevador",
  },
  {
    match: /^LISTING_HAS_GARAGEM$/,
    positive: () => "Com garagem",
  },
  {
    match: /^LISTING_HAS_PISCINA$/,
    positive: () => "Piscina",
  },
  {
    match: /^LISTING_IS_MOBILADO$/,
    positive: () => "Mobilado",
  },
  {
    match: /^LISTING_HAS_VISTA_MAR$/,
    positive: () => "Vista mar",
  },
];

const FALLBACK_LABELS_BY_TARGET: Record<string, string> = {
  metro: "Metro por perto",
  estacao: "Estação por perto",
  escola: "Escolas por perto",
  creche: "Creche por perto",
  farmacia: "Farmácia por perto",
  hospital: "Hospital por perto",
  supermercado: "Supermercado por perto",
  beach: "Praia por perto",
  bar: "Bares por perto",
  nightclub: "Vida noturna por perto",
};

function formatDistance(value?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return "perto";
  if (value < 1000) return `${Math.round(value)}m`;
  const km = value / 1000;
  const oneDecimal = Math.round(km * 10) / 10;
  const text = oneDecimal.toFixed(1).replace(".", ",");
  return `${text}km`;
}

function formatRadius(value?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return "1km";
  return formatDistance(value);
}

function normalizeKey(value?: string): string {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function isRuleConditionMet(rule: ParserRule, listing: ListingEvidence): boolean {
  const key = rule.featureKey ?? "";
  const operator = String(rule.operator ?? "").toLowerCase();
  const rawValue = rule.value;

  if (!key || !operator) return false;

  if (operator === "eq") {
    const target = Boolean(rawValue);
    const actual = Boolean(listing.flags?.[key]);
    return actual === target;
  }

  const expected = toNumber(rawValue);
  if (expected === null) return false;

  let actual: number | undefined;
  if (/_MIN_M$/.test(key)) actual = listing.distances?.[key];
  if (/_COUNT_\d+M$/.test(key)) actual = listing.counts?.[key];
  if (typeof actual !== "number" || !Number.isFinite(actual)) return false;

  if (operator === "lte") return actual <= expected;
  if (operator === "gte") return actual >= expected;
  return false;
}

function extractRuleActual(rule: ParserRule, listing: ListingEvidence) {
  const key = rule.featureKey ?? "";
  if (/_MIN_M$/.test(key)) {
    return { distance: listing.distances?.[key] };
  }
  const countMatch = key.match(/_COUNT_(\d+)M$/);
  if (countMatch) {
    return {
      count: listing.counts?.[key],
      radiusMeters: Number(countMatch[1]),
    };
  }
  return {};
}

function labelFromRule(rule: ParserRule, listing: ListingEvidence, isWarning = false): string {
  const key = normalizeKey(rule.featureKey);
  const template = FEATURE_RULE_TEMPLATES.find((item) => item.match.test(key));
  if (template) {
    const actual = extractRuleActual(rule, listing);
    if (isWarning && template.warning) return template.warning(actual);
    return template.positive(actual);
  }
  const target = String(rule.target ?? "").toLowerCase();
  if (target && FALLBACK_LABELS_BY_TARGET[target]) {
    return isWarning ? `Atenção com ${FALLBACK_LABELS_BY_TARGET[target].toLowerCase()}` : FALLBACK_LABELS_BY_TARGET[target];
  }
  if (rule.featureKey) return rule.featureKey;
  return target || "Preferência";
}

function maybeTrimForBullet(text: string): string {
  const clean = text.trim();
  if (clean.length <= 52) return clean;
  return `${clean.slice(0, 49).trimEnd()}...`;
}

function pickInsight(parsed: ParsedIntent, listing: ListingEvidence, bullets: string[]): string | undefined {
  const intents = parsed.lifestyleIntents ?? {};
  const property = parsed.propertyIntents ?? {};
  const has = (key: string, min = 0.5) => (intents[key] ?? 0) >= min || (property[key] ?? 0) >= min;
  const hasBullet = (needle: string) => bullets.some((b) => b.toLowerCase().includes(needle));

  const school = listing.distances?.EDUCATION_SCHOOL_MIN_M;
  const childcare = listing.distances?.EDUCATION_CHILDCARE_MIN_M;
  const park = listing.distances?.LEISURE_PARK_MIN_M;
  const parkCount = listing.counts?.LEISURE_PARK_COUNT_1000M;
  if (has("FAMILY") && (school || childcare) && (park || (parkCount ?? 0) >= 1) && !hasBullet("família")) {
    return "💡 Boa opção para família.";
  }

  const motorway = listing.distances?.ROAD_MOTORWAY_LINK_MIN_M;
  const parking = listing.distances?.AMENITY_PARKING_MIN_M;
  if (has("CAR_FRIENDLY") && (motorway || parking) && !hasBullet("carro")) {
    return "💡 Boa mobilidade para quem usa carro.";
  }

  const supermarket = listing.distances?.SHOP_SUPERMARKET_MIN_M;
  const pharmacy = listing.distances?.HEALTH_PHARMACY_MIN_M;
  if (has("WALKABLE") && [supermarket, pharmacy].filter(Boolean).length >= 1 && !hasBullet("dia a dia")) {
    return "💡 Dá para resolver o dia a dia a pé.";
  }

  const hasNightlifeAvoid = (parsed.avoid ?? []).some((rule) =>
    /FOOD_(BAR|NIGHTCLUB)_MIN_M/.test(String(rule.featureKey ?? ""))
  );
  const roadFar = typeof listing.distances?.ROAD_MOTORWAY_LINK_MIN_M === "number"
    ? listing.distances.ROAD_MOTORWAY_LINK_MIN_M > 1200
    : false;
  if (has("QUIET") && hasNightlifeAvoid && roadFar && !hasBullet("sossego")) {
    return "💡 Mais sossego no período da noite.";
  }

  const tourism = listing.counts?.TOURISM_SPOTS_COUNT_1500M ?? 0;
  const restaurants = listing.counts?.FOOD_RESTAURANT_COUNT_1000M ?? 0;
  if ((has("INVESTOR") || has("SHORT_TERM_RENTAL")) && (tourism > 0 || restaurants > 0) && !hasBullet("investimento")) {
    return "💡 Potencial para rentabilizar melhor.";
  }

  const premiumSignals = [
    listing.flags?.LISTING_HAS_PISCINA,
    listing.flags?.LISTING_HAS_VISTA_MAR,
    listing.flags?.LISTING_HAS_CONDOMINIO,
  ].filter(Boolean).length;
  if (has("LUXURY") && premiumSignals >= 2 && !hasBullet("premium")) {
    return "💡 Perfil premium com diferenciais fortes.";
  }

  return undefined;
}

function uniqueByText(items: Candidate[]): Candidate[] {
  const seen = new Set<string>();
  const result: Candidate[] = [];
  for (const item of items) {
    const key = item.text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

export function buildCardAiExplanation(
  parsed: ParsedIntent,
  listing: ListingEvidence,
  _locale: Locale
): CardAiExplanation {
  const mustRules = parsed.must ?? [];
  const shouldRules = parsed.should ?? [];
  const avoidRules = parsed.avoid ?? [];

  const candidates: Candidate[] = [];

  for (const rule of mustRules) {
    if (!isRuleConditionMet(rule, listing)) continue;
    candidates.push({
      text: maybeTrimForBullet(labelFromRule(rule, listing, false)),
      importance: 100 + (rule.weight ?? 1) * 10,
    });
  }

  for (const feature of parsed.requiredPropertyFeatures ?? []) {
    const key = normalizeKey(feature);
    const flagKey = `LISTING_HAS_${key}`;
    const hasFlag =
      listing.flags?.[flagKey] ||
      listing.flags?.[key] ||
      (key === "MOBILADO" ? listing.flags?.LISTING_IS_MOBILADO : false);
    if (!hasFlag) continue;
    const label = PROPERTY_FEATURE_LABELS[key];
    if (!label) continue;
    candidates.push({ text: label, importance: 95 });
  }

  for (const rule of shouldRules) {
    if (!isRuleConditionMet(rule, listing)) continue;
    candidates.push({
      text: maybeTrimForBullet(labelFromRule(rule, listing, false)),
      importance: 60 + (rule.weight ?? 1) * 10,
    });
  }

  for (const feature of parsed.preferredPropertyFeatures ?? []) {
    const key = normalizeKey(feature);
    const flagKey = `LISTING_HAS_${key}`;
    const hasFlag =
      listing.flags?.[flagKey] ||
      listing.flags?.[key] ||
      (key === "MOBILADO" ? listing.flags?.LISTING_IS_MOBILADO : false);
    if (!hasFlag) continue;
    const label = PROPERTY_FEATURE_LABELS[key];
    if (!label) continue;
    candidates.push({ text: label, importance: 55 });
  }

  const bullets = uniqueByText(candidates)
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 3)
    .map((item) => item.text);

  let warning: string | undefined;

  const violatedAvoid = avoidRules
    .filter((rule) => isRuleConditionMet(rule, listing))
    .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))[0];
  if (violatedAvoid) {
    warning = `⚠ ${maybeTrimForBullet(labelFromRule(violatedAvoid, listing, true))}.`;
  } else {
    const unmetShould = shouldRules
      .filter((rule) => !isRuleConditionMet(rule, listing))
      .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))[0];
    if (unmetShould) {
      warning = `⚠ Pode ficar aquém em ${labelFromRule(unmetShould, listing, false).toLowerCase()}.`;
    }
  }

  if (!warning && (parsed.avoidedPropertyFeatures ?? []).length) {
    const violatedFeature = (parsed.avoidedPropertyFeatures ?? []).find((feature) => {
      const key = normalizeKey(feature);
      const flagKey = `LISTING_HAS_${key}`;
      return Boolean(listing.flags?.[flagKey] || listing.flags?.[key]);
    });
    if (violatedFeature) {
      const label = PROPERTY_FEATURE_LABELS[normalizeKey(violatedFeature)] ?? violatedFeature.toLowerCase();
      warning = `⚠ Tem ${label.toLowerCase()} e você pediu evitar.`;
    }
  }

  const insight = pickInsight(parsed, listing, bullets);

  const topPercentRaw = listing.rankPercentile ?? listing.topPercent;
  const topPercent =
    typeof topPercentRaw === "number" && Number.isFinite(topPercentRaw)
      ? Math.max(1, Math.round(topPercentRaw))
      : null;
  const matchPercentRaw = listing.matchPercent ?? listing.score?.matchPercent;
  const matchPercent =
    typeof matchPercentRaw === "number" && Number.isFinite(matchPercentRaw)
      ? Math.max(0, Math.min(100, Math.round(matchPercentRaw)))
      : 0;

  const headline =
    topPercent !== null
      ? `Top ${topPercent}% para o seu perfil`
      : `${matchPercent}% compatível`;

  return {
    headline,
    bullets,
    insight,
    warning,
  };
}

