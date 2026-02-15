// src/lib/search/parseSearchQuery.ts
import type { SearchIntent } from "./types";
import { createHash } from "node:crypto";
import { redis } from "@/lib/redis";

// dicts (moved out of this file)
import { CITY_KEYWORDS_PT } from "@/lib/search/dicts/cities.pt";
import { CITY_KEYWORDS_EN } from "@/lib/search/dicts/cities.en";
import { STOPWORDS_PT } from "@/lib/search/dicts/stopwords.pt";
import { STOPWORDS_EN } from "@/lib/search/dicts/stopwords.en";
import {
  PROPERTY_TYPE_MAP,
  KEYWORD_ALIASES,
  OFFER_TYPE_ALIASES,
  SYNONYM_REPLACEMENTS,
} from "@/lib/search/dicts/aliases";
import { REAL_ESTATE_KEYWORDS } from "@/lib/search/dicts/realEstateKeywords";
import {
  FAMILY_INTENT_KEYWORDS_PT,
  AMBIENCE_KEYWORDS_PT,
  NATURE_KEYWORDS_PT,
  COMFORT_KEYWORDS_PT,
  QUALITY_KEYWORDS_PT,
  FAMILY_KEYWORDS_PT,
  MOBILITY_KEYWORDS_PT,
  WORK_KEYWORDS_PT,
  NIGHTLIFE_KEYWORDS_PT,
  URBAN_LIVELY_KEYWORDS_PT,
} from "@/lib/search/dicts/softKeywords.pt";
import {
  FAMILY_INTENT_KEYWORDS_EN,
  AMBIENCE_KEYWORDS_EN,
  NATURE_KEYWORDS_EN,
  COMFORT_KEYWORDS_EN,
  QUALITY_KEYWORDS_EN,
  FAMILY_KEYWORDS_EN,
  MOBILITY_KEYWORDS_EN,
  WORK_KEYWORDS_EN,
  NIGHTLIFE_KEYWORDS_EN,
  URBAN_LIVELY_KEYWORDS_EN,
} from "@/lib/search/dicts/softKeywords.en";
import { detectLanguage } from "@/services/search/promptPipeline";

// NOTE: cache currently disabled for testing (see parseSearchQuery)
const PARSER_CACHE_PREFIX = "ps:v1:";
const PARSER_CACHE_TTL_SECONDS = 60 * 60 * 24 * 30;

const MAX_INT4 = 2_147_483_647;
const clampInt4 = (value?: number) => {
  if (value === undefined) return undefined;
  if (!Number.isFinite(value)) return undefined;
  return Math.min(Math.max(0, Math.round(value)), MAX_INT4);
};

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const normalizeSpaces = (value: string) =>
  value.replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();

const getStopwords = (language: "pt" | "en" | "unknown") =>
  language === "en" ? STOPWORDS_EN : STOPWORDS_PT;

const replaceSynonyms = (value: string) => {
  let output = value;
  SYNONYM_REPLACEMENTS.forEach(([pattern, replacement]) => {
    output = output.replace(pattern, replacement);
  });
  return output;
};

const removeStopwords = (value: string, language: "pt" | "en" | "unknown") => {
  const stopwords = getStopwords(language);
  return value
    .split(" ")
    .filter((term) => term && !stopwords.has(term))
    .join(" ");
};

const parseLocalizedNumber = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return Number.NaN;
  const hasDot = trimmed.includes(".");
  const hasComma = trimmed.includes(",");
  let normalized = trimmed;
  if (hasDot && hasComma) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else if (hasDot) {
    if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
      normalized = normalized.replace(/\./g, "");
    }
  } else if (hasComma) {
    if (/^\d{1,3}(,\d{3})+$/.test(normalized)) {
      normalized = normalized.replace(/,/g, "");
    } else {
      normalized = normalized.replace(",", ".");
    }
  }
  return Number(normalized);
};

const parseNumberWithSuffix = (input: string) => {
  const cleaned = input
    .toLowerCase()
    .replace(/[€$]/g, "")
    .replace(/\beuros?\b/g, "")
    .trim();
  const match = cleaned.match(/([\d.,]+)\s*([a-z]+)?/i);
  if (!match) return null;
  const base = parseLocalizedNumber(match[1]);
  if (Number.isNaN(base)) return null;
  const suffix = (match[2] ?? "").toLowerCase();
  const roundBase = Math.round(base);
  if (suffix.startsWith("k") || suffix.startsWith("mil")) {
    if (base >= 1000) return roundBase;
    return Math.round(base * 1000);
  }
  if (suffix.startsWith("m") || suffix.startsWith("milh")) {
    if (base >= 1_000_000) return roundBase;
    return Math.round(base * 1_000_000);
  }
  return roundBase;
};

const normalizeMoney = (input: string) => {
  const pattern =
    /(?:€\s*)?[\d.,]+\s*(?:k|m|mil(?:h[ãa]o)?(?:es|s)?)\b|[\d.,]+\s*€|[\d.,]+\s*euros?\b/gi;
  return input.replace(pattern, (match) => {
    const value = parseNumberWithSuffix(match);
    return value ? String(value) : match;
  });
};

const normalizeQueryForCache = (input: string) => {
  const language = detectLanguage(input);
  let value = input.toLowerCase();
  value = normalizeText(value);
  value = normalizeMoney(value);
  value = replaceSynonyms(value);
  value = removeStopwords(value, language);
  value = normalizeSpaces(value);
  if (!value) return value;
  const tokens = value.split(" ").filter(Boolean);
  const unique = Array.from(new Set(tokens));
  unique.sort();
  return unique.join(" ");
};

// ---- cache helpers ----
type ParserShort = {
  c?: string;
  ot?: string;
  pt?: string;
  prm?: number;
  prx?: number;
  cm?: number;
  cx?: number;
  im?: number;
  ix?: number;
  rm?: number;
  rx?: number;
  bm?: number;
  bx?: number;
  am?: number;
  ax?: number;
  fm?: number;
  fx?: number;
  y?: number;
  e?: string | string[];
  fh?: string[];
  fn?: string[];
  fe?: boolean;
  st?: string;
  s?: string[];
  m?: "h" | "x" | "s";
};

const hashCacheKey = (value: string) =>
  createHash("sha256").update(value).digest("hex");

const buildCacheKey = (query: string) =>
  `${PARSER_CACHE_PREFIX}${hashCacheKey(normalizeQueryForCache(query))}`;

const readParserCache = async (key: string): Promise<ParserShort | null> => {
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as ParserShort;
  } catch {
    return null;
  }
};

const writeParserCache = async (key: string, parsed: ParserShort) => {
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(parsed), { EX: PARSER_CACHE_TTL_SECONDS });
  } catch {
    // ignore
  }
};

// ---- intent base ----
const buildDefaultIntent = (query: string): SearchIntent => ({
  rawQuery: query,
  searchModeHint: "auto",
  hardFilters: {
    status: "ACTIVE",
  },
  softPreferences: [],
  semanticQuery: query.trim(),
  mustNot: [],
  debug: { notes: [] },
});

// ---- extractors (hard) ----
const extractCity = (normalized: string, language: "pt" | "en" | "unknown") => {
  const pool = language === "en" ? CITY_KEYWORDS_EN : CITY_KEYWORDS_PT;
  return pool.find((name) => normalized.includes(normalizeText(String(name))));
};

const extractPropertyType = (normalized: string) => {
  for (const [alias, value] of Object.entries(PROPERTY_TYPE_MAP)) {
    if (normalized.includes(alias)) return value;
  }
  return undefined;
};

const extractRooms = (normalized: string) => {
  const tMatch = normalized.match(/\bt\s?(\d)\+?\b/);
  if (tMatch) {
    const value = Number(tMatch[1]);
    return Number.isNaN(value) ? undefined : value;
  }
  const roomsMatch = normalized.match(/(\d+)\s?(quartos?|bedrooms?)/);
  if (roomsMatch) {
    const value = Number(roomsMatch[1]);
    return Number.isNaN(value) ? undefined : value;
  }
  return undefined;
};

const extractBaths = (normalized: string) => {
  const match = normalized.match(/(\d+)\s?(wc|casas? de banho|bathrooms?)/);
  if (!match) return undefined;
  const value = Number(match[1]);
  return Number.isNaN(value) ? undefined : value;
};

const extractArea = (normalized: string) => {
  const areaMatch = normalized.match(/(\d+)\s?(?:m2|m²|sqm|sqft)/);
  const minAreaMatch = normalized.match(
    /(?:min|desde|a partir de|at least|minimum)\s?(\d+)\s?(?:m2|m²|sqm|sqft)/
  );
  const maxAreaMatch = normalized.match(
    /(?:max|ate|até|at most|maximum|up to)\s?(\d+)\s?(?:m2|m²|sqm|sqft)/
  );
  return {
    min: minAreaMatch ? Number(minAreaMatch[1]) : undefined,
    max: maxAreaMatch ? Number(maxAreaMatch[1]) : undefined,
    exact: areaMatch ? Number(areaMatch[1]) : undefined,
  };
};

const extractPrice = (normalized: string) => {
  const priceToken = "([\\d.,]+\\s*(?:k|m|mil(?:h[ãa]o)?(?:es|s)?)?)";
  const currencyWord = "(?:eur|euro|euros|€)";
  const between = normalized.match(
    new RegExp(
      `(?:entre|de|desde|a partir de|min|mínimo|minimo)\\s+${priceToken}\\s*(?:${currencyWord})?\\s+(?:a|ate|até|e)\\s+${priceToken}\\s*(?:${currencyWord})?`,
      "i"
    )
  );
  const betweenDash = normalized.match(
    new RegExp(`${priceToken}\\s*(?:${currencyWord})?\\s*[-–]\\s*${priceToken}\\s*(?:${currencyWord})?`, "i")
  );
  const max = normalized.match(
    new RegExp(`(até|ate|max|máximo|maximo|no maximo|no máximo|up to|maximum)\\s+${priceToken}`, "i")
  );
  const min = normalized.match(
    new RegExp(`(desde|min|mínimo|minimo|a partir de|from|minimum|at least)\\s+${priceToken}`, "i")
  );
  let minPrice: number | undefined;
  let maxPrice: number | undefined;
  if (between) {
    minPrice = parseNumberWithSuffix(between[1]) ?? undefined;
    maxPrice = parseNumberWithSuffix(between[2]) ?? undefined;
  } else if (betweenDash) {
    minPrice = parseNumberWithSuffix(betweenDash[1]) ?? undefined;
    maxPrice = parseNumberWithSuffix(betweenDash[2]) ?? undefined;
  } else {
    if (min) minPrice = parseNumberWithSuffix(min[2]) ?? undefined;
    if (max) maxPrice = parseNumberWithSuffix(max[2]) ?? undefined;
  }
  return { min: minPrice, max: maxPrice };
};

const extractEnergy = (normalized: string) => {
  const match = normalized.match(/\b(?:classe|class)\s+([a-g]\+?)\b/);
  return match ? match[1].toUpperCase() : undefined;
};

const extractOfferType = (normalized: string) => {
  for (const entry of OFFER_TYPE_ALIASES) {
    if (entry.aliases.some((alias) => normalized.includes(alias))) {
      return entry.value;
    }
  }
  return undefined;
};

const extractFloor = (normalized: string) => {
  const match = normalized.match(/(\d+)\s?(andar|piso|floor)/);
  if (!match) return undefined;
  const value = Number(match[1]);
  return Number.isNaN(value) ? undefined : value;
};

const extractYearBuilt = (normalized: string) => {
  const match = normalized.match(/(19\d{2}|20\d{2})/);
  if (!match) return undefined;
  const value = Number(match[1]);
  return Number.isNaN(value) ? undefined : value;
};

// ---- location_hint helpers ----
const cutAtStopTokens = (value: string) => {
  const parts = value.split(
    /\b(com|sem|ate|até|desde|min|mínimo|max|máximo|entre|perto|junto|para|por)\b/
  );
  return (parts[0] ?? "").trim();
};

const extractLocationHints = (normalized: string, language: "pt" | "en" | "unknown") => {
  const out: string[] = [];
  const candidates: string[] = [];

  const m1 = normalized.match(/\bconcelho\s+(?:de\s+)?([a-z0-9\s]{3,50})/);
  if (m1?.[1]) candidates.push(m1[1]);

  const m2 = normalized.match(/\b(?:bairro|neighborhood)\s+([a-z0-9\s]{3,50})/);
  if (m2?.[1]) candidates.push(m2[1]);

  const m3 = normalized.match(/\bfreguesia\s+(?:de\s+)?([a-z0-9\s]{3,50})/);
  if (m3?.[1]) candidates.push(m3[1]);

  const m4 = normalized.match(/\bna\s+zona\s+de\s+([a-z0-9\s]{3,50})/);
  if (m4?.[1]) candidates.push(m4[1]);

  // conservative "em/no/na X" capture (1-3 tokens, each >=3 chars)
  for (const match of normalized.matchAll(
    /\b(?:em|no|na)\s+([a-z0-9]{3,}(?:\s+[a-z0-9]{3,}){0,2})\b/g
  )) {
    const x = (match[1] ?? "").trim();
    if (x) candidates.push(x);
  }

  for (const raw of candidates) {
    let hint = normalizeSpaces(raw);
    hint = cutAtStopTokens(hint);
    if (!hint) continue;

    const cityPool = language === "en" ? CITY_KEYWORDS_EN : CITY_KEYWORDS_PT;
    const isCity = cityPool.some((c) => normalizeText(String(c)) === hint);
    if (isCity) continue;

    // avoid generic tokens and already-known intent words
    if (
      ["portugal", "centro", "baixa", "zona", "cidade", "concelho", "bairro", "freguesia"].includes(
        hint
      )
    )
      continue;

    // avoid obviously non-location like features
    if (KEYWORD_ALIASES.some((k) => k.key === hint)) continue;

    out.push(hint);
  }

  return Array.from(new Set(out));
};

// ---- soft preferences ----
const extractSoftPreferences = (normalized: string, language: "pt" | "en" | "unknown") => {
  const normalizedLoose = normalized.replace(/([a-z])\1+/g, "$1");
  const prefs: SearchIntent["softPreferences"] = [];
  const tokens = new Set(normalized.split(/[^a-z0-9]+/).filter(Boolean));
  const looseTokens = new Set(normalizedLoose.split(/[^a-z0-9]+/).filter(Boolean));
  const AMBIENCE_KEYWORDS = language === "en" ? AMBIENCE_KEYWORDS_EN : AMBIENCE_KEYWORDS_PT;
  const NATURE_KEYWORDS = language === "en" ? NATURE_KEYWORDS_EN : NATURE_KEYWORDS_PT;
  const COMFORT_KEYWORDS = language === "en" ? COMFORT_KEYWORDS_EN : COMFORT_KEYWORDS_PT;
  const QUALITY_KEYWORDS = language === "en" ? QUALITY_KEYWORDS_EN : QUALITY_KEYWORDS_PT;
  const FAMILY_KEYWORDS = language === "en" ? FAMILY_KEYWORDS_EN : FAMILY_KEYWORDS_PT;
  const MOBILITY_KEYWORDS = language === "en" ? MOBILITY_KEYWORDS_EN : MOBILITY_KEYWORDS_PT;
  const WORK_KEYWORDS = language === "en" ? WORK_KEYWORDS_EN : WORK_KEYWORDS_PT;
  const NIGHTLIFE_KEYWORDS = language === "en" ? NIGHTLIFE_KEYWORDS_EN : NIGHTLIFE_KEYWORDS_PT;
  const URBAN_LIVELY_KEYWORDS =
    language === "en" ? URBAN_LIVELY_KEYWORDS_EN : URBAN_LIVELY_KEYWORDS_PT;
  const FAMILY_INTENT_KEYWORDS =
    language === "en" ? FAMILY_INTENT_KEYWORDS_EN : FAMILY_INTENT_KEYWORDS_PT;

  const matchesAlias = (alias: string) => {
    const cleaned = normalizeText(alias).replace(/[^a-z0-9]+/g, " ").trim();
    if (!cleaned) return false;
    if (cleaned.includes(" ")) {
      const parts = cleaned.split(" ").filter(Boolean);
      if (parts.some((part) => part.length <= 2)) return false;
      return normalized.includes(cleaned) || normalizedLoose.includes(cleaned);
    }
    if (cleaned.length <= 3) return tokens.has(cleaned) || looseTokens.has(cleaned);
    return normalized.includes(cleaned) || normalizedLoose.includes(cleaned);
  };
  const isNegated = (term: string) => {
    const cleaned = normalizeText(term).replace(/[^a-z0-9]+/g, " ").trim();
    if (!cleaned) return false;
    const pattern = new RegExp(`\\bsem\\s+${cleaned.replace(/\s+/g, "\\\\s+")}\\b`);
    return pattern.test(normalized);
  };

  KEYWORD_ALIASES.forEach((entry) => {
    if (entry.aliases.some(matchesAlias)) {
      // keep as feature (soft)
      prefs.push({ key: "feature", value: entry.key, weight: 0.8 } as any);
    }
  });

  AMBIENCE_KEYWORDS.forEach((term) => {
    const needle = normalizeText(String(term));
    if (normalized.includes(needle) || normalizedLoose.includes(needle)) {
      prefs.push({ key: "ambience", value: String(term), weight: 0.6 } as any);
    }
  });

  if (
    NATURE_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return normalized.includes(needle) || normalizedLoose.includes(needle);
    })
  ) {
    prefs.push({
      key: "ambience",
      value: language === "en" ? "nature" : "natureza",
      weight: 0.6,
    } as any);
  }
  if (
    NIGHTLIFE_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return (normalized.includes(needle) || normalizedLoose.includes(needle)) && !isNegated(String(term));
    })
  ) {
    const strongHints = [
      "forte",
      "intensa",
      "agitada",
      "muita",
      "muito",
      "badalada",
    ];
    const moderateHints = ["moderada", "leve", "tranquila", "alguma"];
    const isStrong = strongHints.some((term) => normalized.includes(term));
    const isModerate = !isStrong && moderateHints.some((term) => normalized.includes(term));
    const strength = isStrong ? "forte" : isModerate ? "moderada" : "moderada";
    prefs.push({
      key: "nightlife_intent",
      value: strength === "forte" ? "vida_noturna_forte" : "vida_noturna_moderada",
      weight: strength === "forte" ? 0.75 : 0.65,
    } as any);
  }
  if (
    URBAN_LIVELY_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return normalized.includes(needle) || normalizedLoose.includes(needle);
    })
  ) {
    prefs.push({
      key: "urban_lively",
      value: language === "en" ? "urban_lively" : "zona animada",
      weight: 0.6,
    } as any);
  }
  if (
    COMFORT_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return normalized.includes(needle) || normalizedLoose.includes(needle);
    })
  ) {
    prefs.push({
      key: "comfort",
      value: language === "en" ? "comfort" : "conforto",
      weight: 0.55,
    } as any);
  }
  if (
    QUALITY_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return normalized.includes(needle) || normalizedLoose.includes(needle);
    })
  ) {
    prefs.push({
      key: "quality",
      value: language === "en" ? "quality" : "qualidade",
      weight: 0.55,
    } as any);
  }
  if (
    FAMILY_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return normalized.includes(needle) || normalizedLoose.includes(needle);
    })
  ) {
    prefs.push({
      key: "family",
      value: language === "en" ? "family" : "familia",
      weight: 0.55,
    } as any);
  }
  if (
    MOBILITY_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return normalized.includes(needle) || normalizedLoose.includes(needle);
    })
  ) {
    prefs.push({
      key: "mobility",
      value: language === "en" ? "mobility" : "mobilidade",
      weight: 0.55,
    } as any);
  }
  if (
    WORK_KEYWORDS.some((term) => {
      const needle = normalizeText(String(term));
      return normalized.includes(needle) || normalizedLoose.includes(needle);
    })
  ) {
    prefs.push({
      key: "work",
      value: language === "en" ? "work" : "centro",
      weight: 0.55,
    } as any);
  }

  // explicit family intent
  if (FAMILY_INTENT_KEYWORDS.some((k) => normalized.includes(normalizeText(String(k))))) {
    prefs.push({
      key: "family",
      value: language === "en" ? "family" : "familia",
      weight: 0.7,
    } as any);
  }

  // existing POI phrase extraction
  const nearRegex =
    /\b(?:perto de|ao lado de|ao lado da|ao lado do|pr[oó]ximo de|proximo de|na zona de|nas redondezas de|na regi[aã]o de|nas proximidades de|junto a|junto ao|junto à|em frente a|em frente ao|em frente à|ao redor de|ao redor da|ao redor do|a poucos metros de|a poucos passos de|near|close to|next to|around|in the area of)\s+([^.,;]+)/g;
  for (const match of normalized.matchAll(nearRegex)) {
    const raw = (match[1] ?? "").trim();
    if (!raw) continue;
    raw
      .split(/\be\b|\bou\b|,|\/|;/)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        if (item.length < 3) return;
        prefs.push({ key: "poi", value: item, weight: 0.55 } as any);
      });
  }

  for (const match of normalized.matchAll(/\b(?:a|em)\s+\d+\s+minutos?\s+(?:de|do|da)\s+([^.,;]+)/g)) {
    const raw = (match[1] ?? "").trim();
    if (!raw) continue;
    raw
      .split(/\be\b|\bou\b|,|\/|;/)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        if (item.length < 3) return;
        prefs.push({ key: "poi", value: item, weight: 0.55 } as any);
      });
  }

  // NEW: location_hint (soft)
  const hints = extractLocationHints(normalized, language);
  hints.forEach((hint) => {
    prefs.push({ key: "location_hint", value: hint, weight: 0.75 } as any);
  });

  // dedupe key+value
  const seen = new Set<string>();
  return prefs.filter((p: any) => {
    const k = `${p.key}:${String(p.value).toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

const extractMustNot = (normalized: string) => {
  const mustNot: SearchIntent["mustNot"] = [];
  const tokens = new Set(normalized.split(/[^a-z0-9]+/).filter(Boolean));

  const matchesAlias = (alias: string) => {
    const cleaned = normalizeText(alias).replace(/[^a-z0-9]+/g, " ").trim();
    if (!cleaned) return false;
    if (cleaned.includes(" ")) {
      const parts = cleaned.split(" ").filter(Boolean);
      if (parts.some((part) => part.length <= 2)) return false;
      return normalized.includes(cleaned);
    }
    if (cleaned.length <= 3) return tokens.has(cleaned);
    return normalized.includes(cleaned);
  };

  KEYWORD_ALIASES.forEach((entry) => {
    entry.aliases.forEach((alias) => {
      const cleaned = normalizeText(alias).replace(/[^a-z0-9]+/g, " ").trim();
      if (!cleaned) return;
      const pattern = new RegExp(`sem\\s+${cleaned}`);
      if (pattern.test(normalized) && matchesAlias(alias)) {
        mustNot.push({ key: entry.key, value: entry.key } as any);
      }
    });
  });

  return mustNot;
};

const extractFeatureTags = (normalized: string) => {
  const features: string[] = [];
  const tokens = new Set(normalized.split(/[^a-z0-9]+/).filter(Boolean));

  const matchesAlias = (alias: string) => {
    const cleaned = normalizeText(alias).replace(/[^a-z0-9]+/g, " ").trim();
    if (!cleaned) return false;
    if (cleaned.includes(" ")) {
      const parts = cleaned.split(" ").filter(Boolean);
      if (parts.some((part) => part.length <= 2)) return false;
      return normalized.includes(cleaned);
    }
    if (cleaned.length <= 3) return tokens.has(cleaned);
    return normalized.includes(cleaned);
  };

  KEYWORD_ALIASES.forEach((entry) => {
    if (entry.aliases.some(matchesAlias)) {
      features.push(entry.key);
    }
  });

  return Array.from(new Set(features));
};

// ---- short serializer ----
const shortFromIntent = (intent: SearchIntent): ParserShort => {
  const filters = intent.hardFilters;
  const out: ParserShort = {};

  if (filters.location?.text) out.c = filters.location.text;
  if (filters.offerType?.value) out.ot = filters.offerType.value;
  if (filters.propertyType?.value) out.pt = filters.propertyType.value;
  if (filters.price?.min !== undefined) out.prm = filters.price.min;
  if (filters.price?.max !== undefined) out.prx = filters.price.max;

  if (filters.rooms?.exact !== undefined) {
    out.rm = filters.rooms.exact;
    out.rx = filters.rooms.exact;
  } else {
    if (filters.rooms?.min !== undefined) out.rm = filters.rooms.min;
    if (filters.rooms?.max !== undefined) out.rx = filters.rooms.max;
  }

  if (filters.baths?.exact !== undefined) {
    out.bm = filters.baths.exact;
    out.bx = filters.baths.exact;
  } else {
    if (filters.baths?.min !== undefined) out.bm = filters.baths.min;
    if (filters.baths?.max !== undefined) out.bx = filters.baths.max;
  }

  if (filters.area?.min !== undefined) out.am = filters.area.min;
  if (filters.area?.max !== undefined) out.ax = filters.area.max;

  if (filters.yearBuilt?.min !== undefined) out.y = filters.yearBuilt.min;
  if (filters.energy?.values?.length) out.e = filters.energy.values;
  if (filters.features?.values?.length) out.fh = filters.features.values;
  if (filters.status) out.st = filters.status;

  if (intent.softPreferences.length) {
    out.s = intent.softPreferences.map((pref: any) => String(pref.value));
  }

  out.m =
    intent.searchModeHint === "hard"
      ? "h"
      : intent.searchModeHint === "semantic"
        ? "s"
        : "x";

  return out;
};

const hasHeuristicSignals = (intent: SearchIntent) => {
  const filters = intent.hardFilters;
  const hardCount = Object.entries(filters).filter(([key, value]) => {
    if (key === "status") return false;
    return Boolean(value);
  }).length;
  return hardCount > 0 || intent.softPreferences.length > 0;
};

// ---- main ----
export async function parseSearchQuery(query: string): Promise<SearchIntent> {
  const language = detectLanguage(query);
  const trimmed = query.trim();
  const normalized = normalizeText(trimmed);
  const intent = buildDefaultIntent(trimmed);

  // ✅ cache disabled while testing
  intent.debug.notes.push("cache disabled");

  // hard: city
  const city = extractCity(normalized, language);
  if (city) {
    intent.hardFilters.location = { text: city, confidence: 0.95 };
  }

  // hard: property type + infer apartment from Tn
  let propertyType = extractPropertyType(normalized);
  const rooms = extractRooms(normalized);
  if (!propertyType && rooms !== undefined) propertyType = "apartamento";
  if (propertyType) {
    intent.hardFilters.propertyType = { value: propertyType, confidence: 0.9 };
  }

  if (rooms !== undefined) {
    intent.hardFilters.rooms = { exact: rooms, confidence: 0.95 };
  }

  const baths = extractBaths(normalized);
  if (baths !== undefined) {
    intent.hardFilters.baths = { exact: baths, confidence: 0.9 };
  }

  const area = extractArea(normalized);
  if (area.min || area.max || area.exact) {
    intent.hardFilters.area = {
      min: area.min ?? area.exact,
      max: area.max ?? area.exact,
      confidence: 0.8,
    };
  }

  const price = extractPrice(normalized);
  if (price.min || price.max) {
    intent.hardFilters.price = {
      min: price.min,
      max: price.max,
      confidence: 0.85,
    };
  }

  const floor = extractFloor(normalized);
  if (floor !== undefined) {
    intent.hardFilters.floor = { exact: floor, confidence: 0.8 };
  }

  const yearBuilt = extractYearBuilt(normalized);
  if (yearBuilt !== undefined) {
    intent.hardFilters.yearBuilt = {
      min: yearBuilt,
      max: yearBuilt,
      confidence: 0.6,
    };
  }

  const energy = extractEnergy(normalized);
  if (energy) {
    intent.hardFilters.energy = { values: [energy], confidence: 0.7 };
  }

  const offerType = extractOfferType(normalized);
  if (offerType) {
    intent.hardFilters.offerType = { value: offerType, confidence: 0.9 };
  }

  // soft + mustnot
  intent.softPreferences = extractSoftPreferences(normalized, language);
  intent.mustNot = extractMustNot(normalized);

  // ✅ NEW: remove soft feature prefs that conflict with mustNot (ex: "sem piscina")
  if (intent.mustNot.length && intent.softPreferences.length) {
    const forbidden = new Set(
      intent.mustNot.map((m: any) => String(m.value || m.key).toLowerCase())
    );

    intent.softPreferences = intent.softPreferences.filter((p: any) => {
      const key = String(p.key || "").toLowerCase();
      const value = String(p.value || "").toLowerCase();
      if (key === "feature" && forbidden.has(value)) return false;
      return true;
    });
  }

  // hard features (keep as original behavior, but remove mustNot conflicts)
  const featureTags = extractFeatureTags(normalized);
  if (featureTags.length) {
    const forbidden = new Set(
      intent.mustNot.map((m: any) => String(m.value || m.key).toLowerCase())
    );
    const filteredFeatureTags = featureTags.filter(
      (f) => !forbidden.has(String(f).toLowerCase())
    );
    if (filteredFeatureTags.length) {
      intent.hardFilters.features = { values: filteredFeatureTags, confidence: 0.7 };
    }
  }

  if (!intent.softPreferences.length && /vista|perto|metro|calma/.test(normalized)) {
    intent.softPreferences.push({ key: "descricao", value: trimmed, weight: 0.5 } as any);
  }

  const hardCount = Object.values(intent.hardFilters).filter(Boolean).length;
  if (hardCount && intent.softPreferences.length === 0) {
    intent.searchModeHint = "hard";
  } else if (!hardCount && intent.softPreferences.length) {
    intent.searchModeHint = "semantic";
  } else {
    intent.searchModeHint = "hybrid";
  }

  if (!trimmed) {
    intent.debug.notes.push("query vazia");
    return intent;
  }

  const hasRealEstateContext = REAL_ESTATE_KEYWORDS.some((term) =>
    normalized.includes(normalizeText(String(term)))
  );
  if (!hasRealEstateContext && !hasHeuristicSignals(intent)) {
    intent.debug.notes.push("sem contexto imobiliario");
    intent.semanticQuery = "";
    return intent;
  }

  // keep debug raw as short (even with cache disabled)
  intent.debug.raw = shortFromIntent(intent);
  return intent;
}
