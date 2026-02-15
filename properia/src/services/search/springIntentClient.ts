import type { SearchIntent } from "./types";
import { parseSearchQuery } from "./parseSearchQuery";

type SpringParseStatus = "OK" | "NEEDS_CLARIFICATION" | "INVALID_PROMPT";
type SpringOfferType = "BUY" | "RENT";
type SpringPropertyType = "APARTMENT" | "HOUSE";

type SpringRule = {
  type: "MUST" | "SHOULD" | "AVOID";
  target?: string | null;
  featureKey?: string | null;
  operator?: string | null;
  value?: number | null;
  weight?: number | null;
};

type SpringIntentResponse = {
  status?: SpringParseStatus;
  message?: string | null;
  lifestyleIntents?: Record<string, number>;
  propertyIntents?: Record<string, number>;
  must?: SpringRule[];
  should?: SpringRule[];
  avoid?: SpringRule[];
  constraints?: {
    roomsMin?: number | null;
    priceMax?: number | null;
    radiusMeters?: number | null;
    offerType?: SpringOfferType | null;
    propertyType?: SpringPropertyType | null;
    city?: string | null;
    cities?: string[] | null;
    excludedCities?: string[] | null;
  } | null;
  requiredPropertyFeatures?: string[];
  preferredPropertyFeatures?: string[];
  avoidedPropertyFeatures?: string[];
};

type ResolveIntentResult = {
  intent: SearchIntent;
  needsClarification: boolean;
  parserSource: "local" | "spring" | "spring_fallback";
  parserStatus?: SpringParseStatus;
  parserMessage?: string | null;
};

const SPRING_FEATURE_TO_TERM: Record<string, string> = {
  TRANSPORT_METRO_MIN_M: "metro",
  TRANSPORT_STATION_MIN_M: "estacao",
  EDUCATION_SCHOOL_MIN_M: "escola",
  EDUCATION_CHILDCARE_MIN_M: "creche",
  HEALTH_HOSPITAL_MIN_M: "hospital",
  HEALTH_PHARMACY_MIN_M: "farmacia",
  SHOP_SUPERMARKET_MIN_M: "supermercado",
  FOOD_BAR_MIN_M: "bar",
  FOOD_NIGHTCLUB_MIN_M: "discoteca",
  BEACH_MIN_M: "praia",
  ROAD_MAJOR_MIN_M: "estrada principal",
  ROAD_MOTORWAY_MIN_M: "autoestrada",
  ROAD_MOTORWAY_LINK_MIN_M: "acesso rapido",
  AMENITY_PARKING_MIN_M: "estacionamento",
  FOOD_RESTAURANT_COUNT_1000M: "restaurantes",
  FOOD_BAR_COUNT_1000M: "bares",
  LEISURE_PARK_COUNT_1000M: "parques",
  TOURISM_SPOTS_COUNT_1500M: "turismo",
};

const SPRING_INTENT_TO_PREF: Record<string, string> = {
  FAMILY: "familia escolas creche",
  QUIET: "zona tranquila silenciosa",
  NIGHTLIFE: "vida noturna",
  CENTRAL: "zona central",
  WALKABLE: "tudo a pe",
  COMMUTE: "metro estacao",
  GREEN: "areas verdes parques",
  SHOPPING: "supermercado comercio shopping",
  HEALTHCARE: "hospital farmacia",
  CONVENIENCE: "servicos por perto",
  INVESTOR: "investimento rentabilidade",
  SHORT_TERM_RENTAL: "alojamento local airbnb",
  CAR_FRIENDLY: "acesso rapido autoestrada estacionamento",
  BEACH: "praia beira mar",
  TOURISM: "turismo",
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const parseEnabled = () => process.env.ENABLE_SPRING_PARSER !== "false";
const requireSpringParser = () => process.env.REQUIRE_SPRING_PARSER === "true";

const getParserUrl = () =>
  (process.env.SPRING_PARSER_URL || process.env.SPRING_SEARCH_PARSER_URL || "").trim();

const buildCandidateUrls = (baseUrl: string) => {
  const out: string[] = [];
  const push = (value: string) => {
    if (!value) return;
    if (!out.includes(value)) out.push(value);
  };

  push(baseUrl);
  try {
    const parsed = new URL(baseUrl);
    if (parsed.hostname === "localhost") {
      const ipv4 = new URL(baseUrl);
      ipv4.hostname = "127.0.0.1";
      push(ipv4.toString());

      const dockerHost = new URL(baseUrl);
      dockerHost.hostname = "host.docker.internal";
      push(dockerHost.toString());
    }
  } catch {
    // ignore invalid URL here; fetch will fail and surface reason
  }
  return out;
};

const hasPrefValue = (intent: SearchIntent, value: string) => {
  const normalized = normalize(value);
  return intent.softPreferences.some((pref) => normalize(pref.value) === normalized);
};

const pushSoftPref = (intent: SearchIntent, key: string, value: string, weight: number) => {
  if (!value || hasPrefValue(intent, value)) return;
  intent.softPreferences.push({ key, value, weight });
};

const mapOfferType = (value?: SpringOfferType | null) => {
  if (value === "BUY") return "Venda";
  if (value === "RENT") return "Arrendamento";
  return undefined;
};

const mapPropertyType = (value?: SpringPropertyType | null) => {
  if (value === "APARTMENT") return "apartamento";
  if (value === "HOUSE") return "moradia";
  return undefined;
};

const applySpringConstraints = (intent: SearchIntent, payload: SpringIntentResponse) => {
  const constraints = payload.constraints;
  if (!constraints) return;

  if (constraints.city) {
    const cityList = [constraints.city, ...(constraints.cities ?? [])]
      .map((city) => city?.trim())
      .filter((city): city is string => Boolean(city));
    if (cityList.length) {
      intent.hardFilters.location = {
        text: Array.from(new Set(cityList)).join(", "),
        confidence: 1,
      };
    }
  }

  if (typeof constraints.priceMax === "number" && Number.isFinite(constraints.priceMax)) {
    const current = intent.hardFilters.price ?? { confidence: 1 };
    intent.hardFilters.price = {
      ...current,
      max: Math.round(constraints.priceMax),
      confidence: 1,
    };
  }

  if (typeof constraints.roomsMin === "number" && Number.isFinite(constraints.roomsMin)) {
    intent.hardFilters.rooms = {
      min: Math.max(0, Math.round(constraints.roomsMin)),
      confidence: 1,
    };
  }

  const offerType = mapOfferType(constraints.offerType);
  if (offerType) {
    intent.hardFilters.offerType = { value: offerType, confidence: 1 };
  }

  const propertyType = mapPropertyType(constraints.propertyType);
  if (propertyType) {
    intent.hardFilters.propertyType = { value: propertyType, confidence: 1 };
  }
};

const applySpringIntentScores = (intent: SearchIntent, payload: SpringIntentResponse) => {
  Object.entries(payload.lifestyleIntents ?? {}).forEach(([key, score]) => {
    if (!Number.isFinite(score) || score <= 0) return;
    const label = SPRING_INTENT_TO_PREF[key];
    if (!label) return;
    pushSoftPref(intent, "spring_intent", label, Math.max(0.4, Math.min(1.2, score)));
  });

  Object.entries(payload.propertyIntents ?? {}).forEach(([key, score]) => {
    if (!Number.isFinite(score) || score <= 0) return;
    pushSoftPref(intent, "spring_property_intent", key.toLowerCase(), Math.max(0.3, Math.min(1, score)));
  });
};

const applySpringRules = (intent: SearchIntent, payload: SpringIntentResponse) => {
  const mustNotSet = new Set(
    intent.mustNot.map((entry) => `${normalize(entry.key)}:${normalize(entry.value)}`)
  );

  const convertRule = (rule: SpringRule, bucket: "must" | "should" | "avoid") => {
    const featureKey = (rule.featureKey ?? "").toUpperCase();
    const target = normalize(rule.target ?? "");
    const term = SPRING_FEATURE_TO_TERM[featureKey] ?? target;
    if (!term) return;

    const weightBase = Math.max(1, Number(rule.weight ?? 1));
    if (bucket === "avoid") {
      const key = `spring_rule:${term}`;
      const sig = `${normalize(key)}:${normalize(term)}`;
      if (mustNotSet.has(sig)) return;
      intent.mustNot.push({ key, value: term });
      mustNotSet.add(sig);
      return;
    }

    const prefWeight =
      bucket === "must"
        ? Math.min(1.4, 0.8 + weightBase * 0.2)
        : Math.min(1.2, 0.5 + weightBase * 0.15);
    pushSoftPref(intent, `spring_rule_${bucket}`, term, prefWeight);
  };

  (payload.must ?? []).forEach((rule) => convertRule(rule, "must"));
  (payload.should ?? []).forEach((rule) => convertRule(rule, "should"));
  (payload.avoid ?? []).forEach((rule) => convertRule(rule, "avoid"));
};

const applyPropertyFeatures = (intent: SearchIntent, payload: SpringIntentResponse) => {
  const required = payload.requiredPropertyFeatures ?? [];
  const preferred = payload.preferredPropertyFeatures ?? [];
  const avoided = payload.avoidedPropertyFeatures ?? [];

  const featureValues = [...required, ...preferred]
    .map((value) => value?.trim().toLowerCase())
    .filter((value): value is string => Boolean(value));
  if (featureValues.length) {
    const existing = new Set((intent.hardFilters.features?.values ?? []).map((v) => normalize(v)));
    const merged = [...(intent.hardFilters.features?.values ?? [])];
    featureValues.forEach((value) => {
      if (!existing.has(normalize(value))) merged.push(value);
    });
    intent.hardFilters.features = {
      values: merged,
      confidence: 1,
    };
  }

  const mustNotSet = new Set(
    intent.mustNot.map((entry) => `${normalize(entry.key)}:${normalize(entry.value)}`)
  );
  avoided.forEach((value) => {
    const feature = value?.trim().toLowerCase();
    if (!feature) return;
    const key = `property_feature_avoid`;
    const sig = `${normalize(key)}:${normalize(feature)}`;
    if (mustNotSet.has(sig)) return;
    intent.mustNot.push({ key, value: feature });
    mustNotSet.add(sig);
  });
};

const mergeSpringIntentIntoLocal = (
  localIntent: SearchIntent,
  springPayload: SpringIntentResponse
) => {
  const merged: SearchIntent = {
    ...localIntent,
    hardFilters: { ...localIntent.hardFilters },
    softPreferences: [...localIntent.softPreferences],
    mustNot: [...localIntent.mustNot],
    debug: { ...localIntent.debug, notes: [...localIntent.debug.notes] },
  };

  applySpringConstraints(merged, springPayload);
  applySpringIntentScores(merged, springPayload);
  applySpringRules(merged, springPayload);
  applyPropertyFeatures(merged, springPayload);

  const springStatus = springPayload.status;
  if (springStatus && springStatus !== "OK") {
    merged.debug.notes.push(`spring_parser_status:${springStatus}`);
    if (springPayload.message) {
      merged.debug.notes.push(`spring_parser_message:${springPayload.message}`);
    }
  } else {
    merged.debug.notes.push("spring_parser_status:OK");
  }
  return merged;
};

const fetchSpringIntent = async (
  query: string
): Promise<{
  payload: SpringIntentResponse | null;
  attempted: boolean;
  failureReason?: string;
}> => {
  const parserUrl = getParserUrl();
  if (!parserUrl || !parseEnabled()) return { payload: null, attempted: false };
  const candidateUrls = buildCandidateUrls(parserUrl);

  const controller = new AbortController();
  const timeoutMs = Number(process.env.SPRING_PARSER_TIMEOUT_MS ?? "8000");
  const timeout = setTimeout(() => controller.abort(), Number.isFinite(timeoutMs) ? timeoutMs : 1800);

  try {
    let lastFailure = "network_error";
    for (const url of candidateUrls) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: query }),
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          lastFailure = `http_${response.status}@${url}`;
          continue;
        }

        try {
          return {
            payload: (await response.json()) as SpringIntentResponse,
            attempted: true,
          };
        } catch {
          lastFailure = `invalid_json@${url}`;
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return { payload: null, attempted: true, failureReason: `timeout@${url}` };
        }
        lastFailure = `network_error@${url}`;
      }
    }
    return { payload: null, attempted: true, failureReason: lastFailure };
  } finally {
    clearTimeout(timeout);
  }
};

export async function resolveSearchIntent(query: string): Promise<ResolveIntentResult> {
  const localIntent = await parseSearchQuery(query);
  const { payload: springPayload, attempted, failureReason } = await fetchSpringIntent(query);
  const parserUrlConfigured = Boolean(getParserUrl() && parseEnabled());

  if (!springPayload) {
    if (requireSpringParser() && parserUrlConfigured) {
      const reason = failureReason ? ` (${failureReason})` : "";
      throw new Error(`spring_parser_unavailable${reason}`);
    }
    const parserSource = attempted ? "spring_fallback" : "local";
    localIntent.debug.notes.push(`spring_parser_source:${parserSource}`);
    if (failureReason) {
      localIntent.debug.notes.push(`spring_parser_failure:${failureReason}`);
    }
    return {
      intent: localIntent,
      needsClarification: false,
      parserSource,
      parserStatus: attempted ? "INVALID_PROMPT" : undefined,
      parserMessage: attempted
        ? `Spring parser indisponível (${failureReason ?? "erro desconhecido"}); usando parser local.`
        : null,
    };
  }

  const merged = mergeSpringIntentIntoLocal(localIntent, springPayload);
  const parserStatus = springPayload.status ?? "OK";
  return {
    intent: merged,
    needsClarification: parserStatus === "NEEDS_CLARIFICATION" || parserStatus === "INVALID_PROMPT",
    parserSource: "spring",
    parserStatus,
    parserMessage: springPayload.message ?? null,
  };
}
