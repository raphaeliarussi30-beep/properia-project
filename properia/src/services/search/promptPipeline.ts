import { REAL_ESTATE_KEYWORDS } from "@/lib/search/dicts/realEstateKeywords";
import { CITY_KEYWORDS_PT } from "@/lib/search/dicts/cities.pt";
import { CITY_KEYWORDS_EN } from "@/lib/search/dicts/cities.en";

export type PromptLanguage = "pt" | "en" | "unknown";
export type PromptDomain = "real_estate" | "non_domain";

const DEFAULT_BLOCKED_TERMS = [
  "sexo",
  "sexual",
  "porn",
  "porno",
  "puta",
  "merda",
  "idiota",
  "bosta",
  "otario",
  "otaria",
  "caralho",
];

const EN_REAL_ESTATE_KEYWORDS = [
  "apartment",
  "apartments",
  "house",
  "home",
  "condo",
  "condominium",
  "rent",
  "rental",
  "buy",
  "sale",
  "for sale",
  "for rent",
  "bedroom",
  "bathroom",
  "sqft",
  "sqm",
  "real estate",
  "listing",
  "neighborhood",
  "near",
  "metro",
  "subway",
  "parking",
  "balcony",
];

const EN_PREFERENCE_TERMS = [
  "quiet",
  "silent",
  "calm",
  "peaceful",
  "residential",
  "family",
  "family friendly",
  "schools",
  "school",
  "parks",
  "park",
  "metro",
  "subway",
  "train",
  "bus",
  "public transport",
];

const PT_SIGNAL_TERMS = [
  "apartamento",
  "moradia",
  "casa",
  "imovel",
  "imóvel",
  "morar",
  "morando",
  "arrendar",
  "arrendamento",
  "alugar",
  "aluguel",
  "comprar",
  "compra",
  "venda",
  "quarto",
  "quartos",
  "banho",
  "banhos",
  "wc",
  "metro",
  "estacao",
  "estação",
  "bairro",
  "zona",
  "imobiliario",
  "animado",
  "animada",
  "tranquilo",
  "tranquila",
  "residencial",
  "vida noturna",
  "restaurante",
  "restaurantes",
  "bar",
  "bares",
  "cafe",
  "café",
  "cafes",
];

const PT_PREFERENCE_TERMS = [
  "silencio",
  "silêncio",
  "calmo",
  "calma",
  "tranquilo",
  "tranquila",
  "sossegado",
  "sossegada",
  "residencial",
  "familiar",
  "familia",
  "família",
  "escola",
  "escolas",
  "creche",
  "parque",
  "parques",
  "verde",
  "metro",
  "estacao",
  "estação",
  "comboio",
  "trem",
  "autocarro",
  "onibus",
  "ônibus",
  "transporte",
  "transportes",
  "zona calma",
  "zona tranquila",
];

const GENERIC_HOUSING_TERMS = [
  "lugar",
  "sitio",
  "sítio",
  "morada",
  "moradia",
  "casa",
  "apto",
  "apartamento",
  "imovel",
  "imóvel",
];

const PT_STOPWORDS = [
  "de",
  "do",
  "da",
  "dos",
  "das",
  "para",
  "por",
  "com",
  "sem",
  "quero",
  "preciso",
  "procuro",
  "busco",
  "gostaria",
];

const EN_STOPWORDS = [
  "the",
  "and",
  "for",
  "with",
  "without",
  "need",
  "want",
  "looking",
  "searching",
  "near",
  "in",
  "to",
];

const normalizeBase = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const normalizeSpaces = (value: string) =>
  value.replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();

const getBlockedTerms = () => {
  const env = process.env.LIMBO_BLOCKED_TERMS ?? "";
  const terms = env
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return terms.length ? terms : DEFAULT_BLOCKED_TERMS;
};

export const normalizePrompt = (input: string) => normalizeSpaces(normalizeBase(input));

export const detectLanguage = (input: string): PromptLanguage => {
  const raw = input.toLowerCase();
  const normalized = normalizePrompt(input);
  const ptHits =
    PT_STOPWORDS.filter((term) => normalized.includes(term)).length +
    (/[ãõçáàâêéíóôú]/i.test(raw) ? 2 : 0);
  const enHits = EN_STOPWORDS.filter((term) => normalized.includes(term)).length;
  if (ptHits === 0 && enHits === 0) return "unknown";
  return ptHits >= enHits ? "pt" : "en";
};

export const isBlockedQuery = (queryText: string) => {
  if (!queryText) return false;
  const normalized = normalizePrompt(queryText);
  const terms = getBlockedTerms().map((term) => normalizePrompt(term));
  const words = normalized.split(" ").filter(Boolean);
  return terms.some((term) => {
    if (!term) return false;
    if (term.includes(" ")) {
      return normalized.includes(term);
    }
    if (term.length <= 3) {
      return words.includes(term);
    }
    return normalized.includes(term);
  });
};

const hasRealEstateSignals = (normalized: string) => {
  // Important: city name alone shouldn't classify as real estate (e.g., "porto weather").
  // We require either (a) a non-city housing signal, or (b) a structured housing pattern.
  const citySignals = [...CITY_KEYWORDS_PT, ...CITY_KEYWORDS_EN].map((t) =>
    normalizeBase(String(t))
  );

  const preferenceSignals = [...PT_PREFERENCE_TERMS, ...EN_PREFERENCE_TERMS].map((t) =>
    normalizeBase(String(t))
  );

  const coreHousingSignals = [
    ...REAL_ESTATE_KEYWORDS,
    ...EN_REAL_ESTATE_KEYWORDS,
    ...GENERIC_HOUSING_TERMS,
    "arrendar",
    "arrendamento",
    "alugar",
    "aluguel",
    "comprar",
    "compra",
    "venda",
  ].map((t) => normalizeBase(String(t)));

  const contextSignals = [
    "zona",
    "bairro",
    "residencial",
    "neighborhood",
    "area",
    "área",
  ].map((t) => normalizeBase(String(t)));

  const lifestyleSignals = [
    "restaurante",
    "restaurantes",
    "bar",
    "bares",
    "cafe",
    "café",
    "cafes",
    "vida noturna",
    "nightlife",
    "animado",
    "animada",
    "lively",
  ].map((t) => normalizeBase(String(t)));

  const hasCity = citySignals.some((term) => normalized.includes(term));
  const hasCoreHousing = coreHousingSignals.some((term) => normalized.includes(term));
  const hasContext = contextSignals.some((term) => normalized.includes(term));
  const hasLifestyle = lifestyleSignals.some((term) => normalized.includes(term));
  const hasPreferences = preferenceSignals.some((term) => normalized.includes(term));

  // Structured patterns that strongly indicate housing search (even if city is present/absent)
  const hasStructured =
    /\b(t\d{1,2})\b/.test(normalized) ||
    /\b\d+\s*(quartos?|bedrooms?)\b/.test(normalized) ||
    /\b\d+\s*(wcs?|banhos?|bathrooms?)\b/.test(normalized) ||
    /[€$]\s*\d+/.test(normalized) ||
    /\b\d+\s*(m2|sqm|sqft)\b/.test(normalized);

  if (hasCoreHousing) return { isRealEstate: true, needsClarification: false };
  if (hasStructured) return { isRealEstate: true, needsClarification: false };
  if (hasPreferences) return { isRealEstate: true, needsClarification: true };
  if (hasContext && hasLifestyle) return { isRealEstate: true, needsClarification: true };

  // City-only queries are treated as non-domain.
  return { isRealEstate: false, needsClarification: false };
};


export const analyzePrompt = (queryText: string) => {
  const normalized = normalizePrompt(queryText);
  const language = detectLanguage(queryText);
  const blocked = isBlockedQuery(queryText);
  const signal = hasRealEstateSignals(normalized);
  const domain: PromptDomain =
    blocked || !normalized || !signal.isRealEstate ? "non_domain" : "real_estate";
  return {
    normalized,
    language,
    blocked,
    domain,
    needsClarification: domain === "real_estate" && signal.needsClarification,
  };
};
