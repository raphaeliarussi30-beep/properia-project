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
  const baseSignals = [
    ...REAL_ESTATE_KEYWORDS,
    ...PT_SIGNAL_TERMS,
    ...EN_REAL_ESTATE_KEYWORDS,
    ...CITY_KEYWORDS_PT,
    ...CITY_KEYWORDS_EN,
    ...GENERIC_HOUSING_TERMS,
  ]
    .map((term) => normalizeBase(String(term)));
  if (baseSignals.some((term) => normalized.includes(term))) return true;
  if (/\b(t\d)\b/.test(normalized)) return true;
  if (/\b\d+\s*(quartos?|bedrooms?)\b/.test(normalized)) return true;
  if (/\b\d+\s*(wcs?|banhos?|bathrooms?)\b/.test(normalized)) return true;
  if (/[€$]\s*\d+/.test(normalized)) return true;
  if (/\b\d+\s*(m2|sqm|sqft)\b/.test(normalized)) return true;
  return false;
};

export const analyzePrompt = (queryText: string) => {
  const normalized = normalizePrompt(queryText);
  const language = detectLanguage(queryText);
  const blocked = isBlockedQuery(queryText);
  const domain: PromptDomain =
    blocked || !normalized || !hasRealEstateSignals(normalized) ? "non_domain" : "real_estate";
  return {
    normalized,
    language,
    blocked,
    domain,
  };
};
