import type { SearchIntent } from "@/services/search/types";
import type { SearchMode } from "@/services/search/types";
import { searchListings } from "@/services/search/searchService";
import {
  buildIntentForCardV1,
  type IntentForCardV1,
  type ParserIntentContractInput,
  type SpringRule,
} from "@/lib/search/intentContract";

type SpringParserIntent = {
  lifestyleIntents?: Record<string, number>;
  propertyIntents?: Record<string, number>;
  constraints?: {
    city?: string;
    offerType?: string;
    propertyType?: string;
    roomsMin?: number;
    priceMax?: number;
  };
  must?: Array<{ featureKey?: string; operator?: string; value?: number; weight?: number }>;
  should?: Array<{ featureKey?: string; operator?: string; value?: number; weight?: number }>;
  avoid?: Array<{ featureKey?: string; operator?: string; value?: number; weight?: number }>;
  requiredPropertyFeatures?: string[];
  preferredPropertyFeatures?: string[];
  avoidedPropertyFeatures?: string[];
};

type RequestConstraints = {
  city?: string;
  location?: string;
  offerType?: string;
  propertyType?: string;
  priceMin?: number;
  priceMax?: number;
  roomsMin?: number;
  roomsMax?: number;
  bathsMin?: number;
  areaMin?: number;
  areaMax?: number;
  status?: string;
};

const SPRING_BASE_URL = process.env.SPRING_SEARCH_BASE_URL ?? "http://localhost:8081";
const USE_SPRING_SEARCH_ENGINE = process.env.USE_SPRING_SEARCH_ENGINE !== "false";

const toInt = (value: string | null) => {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : undefined;
};

const parseRoomsBounds = (value: string | null) => {
  if (!value) return { roomsMin: undefined as number | undefined, roomsMax: undefined as number | undefined };
  const tokens = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const numbers: number[] = [];
  let plusMin: number | undefined;

  for (const token of tokens) {
    const plus = token.match(/(\d+)\s*\+/);
    if (plus) {
      plusMin = Number(plus[1]);
      continue;
    }
    const range = token.match(/(\d+)\s*-\s*(\d+)/);
    if (range) {
      numbers.push(Number(range[1]), Number(range[2]));
      continue;
    }
    const exact = token.match(/(\d+)/);
    if (exact) numbers.push(Number(exact[1]));
  }

  if (plusMin !== undefined) return { roomsMin: plusMin, roomsMax: undefined };
  if (!numbers.length) return { roomsMin: undefined, roomsMax: undefined };
  return { roomsMin: Math.min(...numbers), roomsMax: Math.max(...numbers) };
};

const normalizeOfferType = (value?: string | null) => {
  if (!value) return undefined;
  const v = value.trim().toLowerCase();
  if (!v) return undefined;
  if (v.includes("arrend") || v.includes("rent") || v.includes("alug")) return "RENT";
  if (v.includes("vend") || v.includes("buy") || v.includes("compr")) return "BUY";
  return value;
};

const FEATURE_KEY_TO_TEXT: Record<string, string> = {
  TRANSPORT_METRO_MIN_M: "perto do metro",
  TRANSPORT_STATION_MIN_M: "perto da estacao",
  EDUCATION_SCHOOL_MIN_M: "perto de escola",
  EDUCATION_CHILDCARE_MIN_M: "perto de creche",
  HEALTH_PHARMACY_MIN_M: "perto da farmacia",
  HEALTH_HOSPITAL_MIN_M: "perto de hospital",
  SHOP_SUPERMARKET_MIN_M: "perto de supermercado",
  LEISURE_PARK_MIN_M: "perto de parque",
  LEISURE_PARK_COUNT_1000M: "parques",
  FOOD_BAR_MIN_M: "bares",
  FOOD_BAR_COUNT_1000M: "bares",
  FOOD_NIGHTCLUB_MIN_M: "discoteca",
  FOOD_RESTAURANT_COUNT_1000M: "restaurantes",
  ROAD_MOTORWAY_LINK_MIN_M: "acesso rapido",
  ROAD_MOTORWAY_MIN_M: "autoestrada",
  ROAD_MAJOR_MIN_M: "rua movimentada",
  AMENITY_PARKING_MIN_M: "estacionamento",
  BEACH_MIN_M: "praia",
  TOURISM_SPOTS_COUNT_1500M: "turismo",
};

const FEATURE_CODE_TO_TEXT: Record<string, string> = {
  VARANDA: "varanda",
  ELEVADOR: "elevador",
  GARAGEM: "garagem",
  PISCINA: "piscina",
  MOBILADO: "mobilado",
  VISTA_MAR: "vista mar",
};

const LIFESTYLE_INTENT_TO_TEXT: Record<string, string> = {
  COMMUTE: "perto do metro",
  WALKABLE: "vida a pe",
  QUIET: "zona calma",
  NIGHTLIFE: "vida noturna",
  FAMILY: "familiar",
  GREEN: "areas verdes",
  CENTRAL: "zona central",
  CAR_FRIENDLY: "acesso rapido",
  BEACH: "perto da praia",
  HEALTHCARE: "perto de hospital",
  SHOPPING: "shopping",
  SHORT_TERM_RENTAL: "investimento turistico",
};

const PROPERTY_INTENT_TO_TEXT: Record<string, string> = {
  MODERN: "moderno",
  VIEW: "vista",
  LUXURY: "alto padrao",
  INVESTMENT: "investimento",
};

const toFeatureText = (featureKey?: string) => {
  if (!featureKey) return "";
  return FEATURE_KEY_TO_TEXT[featureKey] ?? featureKey.toLowerCase();
};

const toPropertyFeatureText = (feature?: string) => {
  if (!feature) return "";
  return FEATURE_CODE_TO_TEXT[feature] ?? feature.toLowerCase();
};

const toSoftPreferenceFromRule = (rule: SpringRule, baseWeight: number) => {
  const value = toFeatureText(rule.featureKey);
  if (!value) return null;
  return {
    key: rule.featureKey ?? value,
    value,
    weight: Math.max(1, Math.round((rule.weight ?? 1) * baseWeight)),
  };
};

const toIntentForCard = (parsedIntent?: SpringParserIntent): IntentForCardV1 =>
  buildIntentForCardV1(parsedIntent as ParserIntentContractInput);

const toTsIntent = (
  query: string,
  parsedIntent?: SpringParserIntent,
  constraints?: RequestConstraints
): SearchIntent => {
  const hardFilters: SearchIntent["hardFilters"] = {};
  if (constraints?.status) hardFilters.status = constraints.status;
  if (constraints?.city || constraints?.location) {
    hardFilters.location = {
      text: constraints?.city ?? constraints?.location ?? "",
      confidence: 1,
    };
  }
  if (constraints?.propertyType) {
    hardFilters.propertyType = { value: constraints.propertyType, confidence: 1 };
  }
  if (constraints?.offerType) {
    hardFilters.offerType = { value: constraints.offerType, confidence: 1 };
  }
  if (constraints?.priceMin !== undefined || constraints?.priceMax !== undefined) {
    hardFilters.price = {
      min: constraints?.priceMin,
      max: constraints?.priceMax,
      confidence: 1,
    };
  }
  if (constraints?.roomsMin !== undefined || constraints?.roomsMax !== undefined) {
    hardFilters.rooms = {
      min: constraints?.roomsMin,
      max: constraints?.roomsMax,
      exact:
        constraints?.roomsMin !== undefined &&
        constraints?.roomsMax !== undefined &&
        constraints.roomsMin === constraints.roomsMax
          ? constraints.roomsMin
          : undefined,
      confidence: 1,
    };
  }
  if (constraints?.bathsMin !== undefined) {
    hardFilters.baths = { min: constraints.bathsMin, confidence: 1 };
  }
  if (constraints?.areaMin !== undefined || constraints?.areaMax !== undefined) {
    hardFilters.area = { min: constraints?.areaMin, max: constraints?.areaMax, confidence: 1 };
  }

  const requiredFeatures = parsedIntent?.requiredPropertyFeatures ?? [];
  if (requiredFeatures.length) {
    hardFilters.features = {
      values: requiredFeatures.map(toPropertyFeatureText).filter(Boolean),
      confidence: 1,
    };
  }

  const softPreferences: SearchIntent["softPreferences"] = [];
  const mustNot: SearchIntent["mustNot"] = [];

  (parsedIntent?.must ?? []).forEach((rule) => {
    const item = toSoftPreferenceFromRule(rule, 2.5);
    if (item) softPreferences.push(item);
  });
  (parsedIntent?.should ?? []).forEach((rule) => {
    const item = toSoftPreferenceFromRule(rule, 1.5);
    if (item) softPreferences.push(item);
  });
  (parsedIntent?.preferredPropertyFeatures ?? []).forEach((feature) => {
    const value = toPropertyFeatureText(feature);
    if (!value) return;
    softPreferences.push({
      key: `PROPERTY_${feature}`,
      value,
      weight: 2,
    });
  });
  Object.entries(parsedIntent?.lifestyleIntents ?? {}).forEach(([key, score]) => {
    const value = LIFESTYLE_INTENT_TO_TEXT[key] ?? key.toLowerCase();
    softPreferences.push({
      key: `LIFESTYLE_${key}`,
      value,
      weight: Math.max(1, Math.round((score ?? 0) * 3)),
    });
  });
  Object.entries(parsedIntent?.propertyIntents ?? {}).forEach(([key, score]) => {
    const value = PROPERTY_INTENT_TO_TEXT[key] ?? key.toLowerCase();
    softPreferences.push({
      key: `PROPERTY_INTENT_${key}`,
      value,
      weight: Math.max(1, Math.round((score ?? 0) * 3)),
    });
  });

  (parsedIntent?.avoid ?? []).forEach((rule) => {
    const value = toFeatureText(rule.featureKey);
    if (!value) return;
    mustNot.push({ key: rule.featureKey ?? value, value });
  });
  (parsedIntent?.avoidedPropertyFeatures ?? []).forEach((feature) => {
    const value = toPropertyFeatureText(feature);
    if (!value) return;
    mustNot.push({ key: `PROPERTY_${feature}`, value });
  });

  const dedupedSoft = new Map<string, { key: string; value: string; weight: number }>();
  softPreferences.forEach((pref) => {
    const dedupeKey = `${pref.key}|${pref.value}`;
    const current = dedupedSoft.get(dedupeKey);
    if (!current || pref.weight > current.weight) dedupedSoft.set(dedupeKey, pref);
  });

  const dedupedMustNot = new Map<string, { key: string; value: string }>();
  mustNot.forEach((item) => {
    const dedupeKey = `${item.key}|${item.value}`;
    if (!dedupedMustNot.has(dedupeKey)) dedupedMustNot.set(dedupeKey, item);
  });

  return {
    rawQuery: query,
    searchModeHint: "hard",
    hardFilters,
    softPreferences: Array.from(dedupedSoft.values()),
    semanticQuery: "",
    mustNot: Array.from(dedupedMustNot.values()),
    debug: {
      notes: [
        "spring_proxy",
        "intent_mapped_from_parser",
      ],
      raw: parsedIntent,
    },
  };
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const q = searchParams.get("q")?.trim() ?? "";
  const queryId = crypto.randomUUID();
  const mode = (searchParams.get("mode")?.trim() as SearchMode | null) ?? "auto";
  const page = toInt(searchParams.get("page")) ?? 1;
  const limit = toInt(searchParams.get("limit")) ?? 12;

  const city = searchParams.get("city")?.trim() || undefined;
  const location = city;
  const offerType = normalizeOfferType(searchParams.get("offerType")?.trim());
  const propertyType = searchParams.get("propertyType")?.trim() || undefined;
  const priceMin = toInt(searchParams.get("minPrice"));
  const priceMax = toInt(searchParams.get("maxPrice"));
  const bathsMin = toInt(searchParams.get("baths"));
  const areaMin = toInt(searchParams.get("minArea"));
  const areaMax = toInt(searchParams.get("maxArea"));
  const status = searchParams.get("status")?.trim() || undefined;
  const { roomsMin, roomsMax } = parseRoomsBounds(searchParams.get("rooms"));

  let parsedIntent: SpringParserIntent = {};
  if (q) {
    try {
      const parserResponse = await fetch(`${SPRING_BASE_URL}/api/parser/intent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: q }),
        cache: "no-store",
      });
      if (parserResponse.ok) {
        parsedIntent = (await parserResponse.json()) as SpringParserIntent;
      }
    } catch {
      parsedIntent = {};
    }
  }

  const constraints: RequestConstraints = {
      city: city ?? parsedIntent.constraints?.city,
      location,
      offerType: offerType ?? normalizeOfferType(parsedIntent.constraints?.offerType),
      propertyType: propertyType ?? parsedIntent.constraints?.propertyType,
      priceMin,
      priceMax: priceMax ?? parsedIntent.constraints?.priceMax,
      roomsMin: roomsMin ?? parsedIntent.constraints?.roomsMin,
      roomsMax,
      bathsMin,
      areaMin,
      areaMax,
      status,
    };
  const body = {
    constraints,
    must: parsedIntent.must ?? [],
    should: parsedIntent.should ?? [],
    avoid: parsedIntent.avoid ?? [],
    requiredPropertyFeatures: parsedIntent.requiredPropertyFeatures ?? [],
    preferredPropertyFeatures: parsedIntent.preferredPropertyFeatures ?? [],
    avoidedPropertyFeatures: parsedIntent.avoidedPropertyFeatures ?? [],
    queryId,
    page,
    limit,
    normalizedQuery: q,
  };

  if (!USE_SPRING_SEARCH_ENGINE) {
    try {
      const legacy = await searchListings({
        q,
        mode,
        page,
        limit,
        explicitFilters: {
          city: city ? [city] : undefined,
          minPrice: priceMin,
          maxPrice: priceMax,
          rooms:
            roomsMin !== undefined && roomsMax !== undefined && roomsMin === roomsMax
              ? [roomsMin]
              : undefined,
          status,
          propertyType,
          offerType,
          baths: bathsMin,
          minArea: areaMin,
          maxArea: areaMax,
        },
      });

      const data = legacy as Record<string, unknown>;
      if (!("promptIntent" in data)) data.promptIntent = null;
      if (!("summary" in data)) data.summary = null;
      if (!("parsedFilters" in data)) data.parsedFilters = null;
      if (!("needsFeedback" in data)) data.needsFeedback = false;
      if (!("intentOptions" in data)) data.intentOptions = [];
      if (!("suggestedIntents" in data)) data.suggestedIntents = [];
      if (!("blockedReason" in data)) data.blockedReason = null;
      if (!("suggestedPrompt" in data)) data.suggestedPrompt = null;
      if (!("genericPrompt" in data)) data.genericPrompt = false;
      if (!("outOfDomain" in data)) data.outOfDomain = false;
      if (!("domain" in data)) data.domain = "real_estate";
      if (!("language" in data)) data.language = "pt";
      if (!("normalizedQuery" in data)) data.normalizedQuery = q;
      if (!("page" in data)) data.page = page;
      if (!("limit" in data)) data.limit = limit;
      if (!("hasMore" in data)) data.hasMore = false;
      if (!("intentForCard" in data)) data.intentForCard = null;

      data.debugQuery = {
        ...(typeof data.debugQuery === "object" && data.debugQuery !== null
          ? (data.debugQuery as Record<string, unknown>)
          : {}),
        source: "legacy_ts",
        engine: "legacy_ts",
        queryId,
      };

      return Response.json(data);
    } catch {
      return Response.json(
        {
          intent: toTsIntent(q, parsedIntent, constraints),
          intentForCard: null,
          promptIntent: null,
          summary: null,
          parsedFilters: null,
          mode: "hard",
          results: [],
          needsFeedback: false,
          intentOptions: [],
          suggestedIntents: [],
          blocked: false,
          blockedReason: null,
          suggestedPrompt: null,
          needsClarification: false,
          genericPrompt: false,
          outOfDomain: false,
          domain: "real_estate",
          language: "pt",
          normalizedQuery: q,
          debugQuery: { source: "legacy_ts_exception", engine: "legacy_ts", queryId },
          page,
          limit,
          hasMore: false,
        },
        { status: 200 }
      );
    }
  }

  try {
    const springResponse = await fetch(`${SPRING_BASE_URL}/api/search/listings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (!springResponse.ok) {
      return Response.json(
        {
          intent: toTsIntent(q, parsedIntent, constraints),
          intentForCard: toIntentForCard(parsedIntent),
          promptIntent: null,
          summary: null,
          parsedFilters: null,
          mode: "hard",
          results: [],
          needsFeedback: false,
          intentOptions: [],
          suggestedIntents: [],
          blocked: false,
          blockedReason: null,
          suggestedPrompt: null,
          needsClarification: false,
          genericPrompt: false,
          outOfDomain: false,
          domain: "real_estate",
          language: "pt",
          normalizedQuery: q,
          debugQuery: {
            source: "spring_proxy_error",
            engine: "spring_v1",
            status: springResponse.status,
            queryId,
          },
          page,
          limit,
          hasMore: false,
        },
        { status: 200 }
      );
    }

    const data = (await springResponse.json()) as Record<string, unknown>;
    data.intent = toTsIntent(q, parsedIntent, constraints);
    data.intentForCard = toIntentForCard(parsedIntent);
    if (!("promptIntent" in data)) data.promptIntent = null;
    if (!("summary" in data)) data.summary = null;
    if (!("parsedFilters" in data)) data.parsedFilters = null;
    if (!("needsFeedback" in data)) data.needsFeedback = false;
    if (!("intentOptions" in data)) data.intentOptions = [];
    if (!("suggestedIntents" in data)) data.suggestedIntents = [];
    if (!("blockedReason" in data)) data.blockedReason = null;
    if (!("suggestedPrompt" in data)) data.suggestedPrompt = null;
    if (!("genericPrompt" in data)) data.genericPrompt = false;
    if (!("outOfDomain" in data)) data.outOfDomain = false;
    if (!("domain" in data)) data.domain = "real_estate";
    if (!("language" in data)) data.language = "pt";
    if (!("normalizedQuery" in data)) data.normalizedQuery = q;
    if (!("page" in data)) data.page = page;
    if (!("limit" in data)) data.limit = limit;
    if (!("hasMore" in data)) data.hasMore = false;
    if (!("debugQuery" in data) || !data.debugQuery || typeof data.debugQuery !== "object") {
      data.debugQuery = { source: "spring_proxy", engine: "spring_v1", queryId };
    } else {
      data.debugQuery = {
        ...(data.debugQuery as Record<string, unknown>),
        engine: "spring_v1",
        queryId,
      };
    }

    return Response.json(data);
  } catch {
    return Response.json(
      {
        intent: toTsIntent(q, parsedIntent, constraints),
        intentForCard: toIntentForCard(parsedIntent),
        promptIntent: null,
        summary: null,
        parsedFilters: null,
        mode: "hard",
        results: [],
        needsFeedback: false,
        intentOptions: [],
        suggestedIntents: [],
        blocked: false,
        blockedReason: null,
        suggestedPrompt: null,
        needsClarification: false,
        genericPrompt: false,
        outOfDomain: false,
        domain: "real_estate",
        language: "pt",
        normalizedQuery: q,
        debugQuery: { source: "spring_proxy_exception", engine: "spring_v1", queryId },
        page,
        limit,
        hasMore: false,
      },
      { status: 200 }
    );
  }
}
