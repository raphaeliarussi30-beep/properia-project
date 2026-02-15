import {
  normalizeForCompare,
  normalizeTextField,
  stripDiacritics,
} from "@/lib/normalize";
import type { ParsedSearchQuery } from "./types";

const CITY_LIST = [
  // Grandes cidades
  "lisboa", "porto", "braga", "coimbra", "aveiro", "faro",
  "setubal", "leiria", "viseu", "viana do castelo",
  "guarda", "beja", "evora", "braganca", "castelo branco",
  "portalegre", "santarem", "vila real",

  // Área Metropolitana do Porto
  "gaia", "vila nova de gaia", "matosinhos", "maia",
  "gondomar", "valongo", "espinho", "povoa de varzim",
  "vila do conde", "trofa", "santo tirso", "paredes",
  "penafiel", "lousada", "felgueiras", "amarante",

  // Área Metropolitana de Lisboa
  "amadora", "odivelas", "oeiras", "cascais", "sintra",
  "almada", "barreiro", "moita", "montijo", "alcochete",
  "seixal", "mafra", "loures", "vila franca de xira",

  // Norte
  "guimaraes", "barcelos", "famalicao", "vila nova de famalicao",
  "chaves", "mirandela", "macedo de cavaleiros",
  "arcos de valdevez", "moncao", "valenca",
  "ponte de lima", "esposende",

  // Centro
  "figueira da foz", "covilha", "fundao", "torres vedras",
  "caldas da rainha", "obidos", "nazare", "alcobaca",
  "pombal", "tomar", "abrantes", "sines",

  // Alentejo
  "elvas", "estremoz", "reguengos de monsaraz",
  "serpa", "mourao", "alcacer do sal", "grandola",

  // Algarve
  "portimao", "lagos", "albufeira", "loule",
  "tavira", "olhao", "silves", "vilamoura",

  // Madeira
  "funchal", "camara de lobos", "machico", "santana", "calheta",

  // Açores
  "ponta delgada", "ribeira grande", "lagos", // (lagos já listado mas mantemos cobertura)
  "angra do heroismo", "horta", "praia da vitoria"
];


const HARD_FEATURE_KEYWORDS = [
  "varanda",
  "garagem",
  "elevador",
  "piscina",
  "mobilado",
  "vista mar",
  "metro",
];
const SOFT_FEATURE_KEYWORDS = [
  "iluminado",
  "bem iluminado",
  "reformado",
  "remodelado",
  "renovado",
  "novo",
  "antigo",
  "vintage",
  "retro",
  "retrô",
  "moderno",
  "minimalista",
  "industrial",
  "rustico",
  "rústico",
  "luxo",
  "premium",
  "alto padrão",
  "alto padrao",
  "cozinha equipada",
  "cozinha americana",
  "cozinha integrada",
  "open space",
  "closet",
  "roupeiros embutidos",
  "armarios embutidos",
  "armários embutidos",
  "despensa",
  "lavandaria",
  "lavanderia",
  "academia",
  "ginasio",
  "ginásio",
  "playground",
  "churrasqueira",
  "area gourmet",
  "área gourmet",
  "salao de festas",
  "salão de festas",
  "portaria 24h",
  "portaria 24 horas",
  "seguranca",
  "segurança",
  "pet friendly",
  "aceita animais",
  "aceita pets",
  "acessivel",
  "acessível",
  "adaptado",
  "acessibilidade",
  "vista aberta",
  "vista panoramica",
  "vista panorâmica",
  "vista cidade",
  "vista parque",
];

const OFFER_RENT = /\b(arrendar|alugar|aluguel|renda|arrendamento)\b/i;
const OFFER_BUY = /\b(comprar|venda|comprado|comprar)\b/i;

const PROPERTY_TYPE_MAP: Record<string, string> = {
  apartamento: "apartamento",
  apto: "apartamento",
  casa: "moradia",
  moradia: "moradia",
};

const numberFromToken = (raw: string) => {
  const cleaned = raw.replace(/\s+/g, "").toLowerCase();
  const suffixMatch = cleaned.match(/(k|mil|m|milhao|milhão)$/);
  const suffix = suffixMatch ? suffixMatch[1] : undefined;
  const numericPart = cleaned.replace(/[^\d.,]/g, "");
  if (!numericPart) return undefined;
  let normalized = numericPart;
  if (suffix === "m" && numericPart.includes(".") && !numericPart.includes(",")) {
    normalized = numericPart;
  } else {
    normalized = numericPart.replace(/\./g, "").replace(/,/g, ".");
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return undefined;
  if (suffix === "k") return Math.round(value * 1000);
  if (suffix === "mil") return Math.round(value * 1000);
  if (suffix === "m" || suffix === "milhao" || suffix === "milhão") {
    return Math.round(value * 1_000_000);
  }
  return Math.round(value);
};

const extractPrice = (query: string) => {
  let min: number | undefined;
  let max: number | undefined;
  const rangeRegex = /(de|entre)\s+([0-9.,]+\s*(?:k|mil|m|milhao|milhão)?)\s+(?:a|até|ate|-)\s+([0-9.,]+\s*(?:k|mil|m|milhao|milhão)?)/i;
  const rangeMatch = query.match(rangeRegex);
  if (rangeMatch) {
    min = numberFromToken(rangeMatch[2]);
    max = numberFromToken(rangeMatch[3]);
  }
  const maxRegex = /(até|ate|<=|<)\s*([0-9.,]+\s*(?:k|mil|m|milhao|milhão)?)/i;
  const maxMatch = query.match(maxRegex);
  if (maxMatch) {
    max = numberFromToken(maxMatch[2]);
  }
  const minRegex = /(>=|>)(\s*[0-9.,]+\s*(?:k|mil|m|milhao|milhão)?)/i;
  const minMatch = query.match(minRegex);
  if (minMatch) {
    min = numberFromToken(minMatch[2]);
  }
  if (min !== undefined && min < 0) min = 0;
  if (max !== undefined && max < 0) max = 0;
  if (min !== undefined && max !== undefined && min > max) {
    [min, max] = [max, min];
  }
  return { min, max };
};

const extractRooms = (query: string) => {
  const tMatch = query.match(/\bT(\d{1,2})\b/i);
  if (tMatch) return Number(tMatch[1]);
  const match = query.match(/\b(\d{1,2})\s*(quartos|bedrooms|quarto)\b/i);
  if (match) return Number(match[1]);
  return undefined;
};

const extractBaths = (query: string) => {
  const match = query.match(/\b(\d{1,2})\s*(banhos|wc|casas de banho|bathrooms?)\b/i);
  if (match) return Number(match[1]);
  return undefined;
};

const extractArea = (query: string) => {
  // Supports: "120m2", "> 120 m2", ">=120 m²", "< 90m2", "<= 90 m2"
  const match = query.match(/([<>]=?)?\s*(\d{2,4})\s*(m2|m²|metros?)\b/i);
  if (!match) return {};
  const op = match[1];
  const value = Number(match[2]);
  if (!Number.isFinite(value)) return {};
  if (op?.startsWith(">")) return { min: value };
  if (op?.startsWith("<")) return { max: value };
  return { min: value, max: value };
};


const extractLocation = (query: string) => {
  const normalized = normalizeForCompare(query);
  return CITY_LIST.find((city) => normalized.includes(city));
};

const extractPropertyType = (query: string) => {
  const normalized = normalizeForCompare(query);
  return Object.keys(PROPERTY_TYPE_MAP).find((key) => normalized.includes(key));
};

const extractFeatures = (query: string) => {
  const normalized = normalizeForCompare(query);
  const hard = HARD_FEATURE_KEYWORDS.filter((feature) => normalized.includes(feature));
  const soft = SOFT_FEATURE_KEYWORDS.filter((feature) => normalized.includes(feature));
  return { hard, soft };
};

const stripMatches = (value: string, matches: Array<string | number | undefined>) => {
  let out = value;
  matches.forEach((match) => {
    if (!match) return;
    const safe = String(match).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(safe, "gi"), " ");
  });
  return out;
};

export const parseSearchQuery = (rawQuery: string): ParsedSearchQuery => {
  const query = normalizeTextField(rawQuery || "");
  const normalized = stripDiacritics(query.toLowerCase());
  const location = extractLocation(normalized);
  const price = extractPrice(normalized);
  const rooms = extractRooms(normalized);
  const baths = extractBaths(normalized);
  const area = extractArea(normalized);
  const propertyTypeKey = extractPropertyType(normalized);
  const propertyType = propertyTypeKey ? PROPERTY_TYPE_MAP[propertyTypeKey] : undefined;
  const offerType = OFFER_RENT.test(normalized)
    ? "Arrendamento"
    : OFFER_BUY.test(normalized)
      ? "Venda"
      : undefined;
  const features = extractFeatures(normalized);
  const isPreference = /prefer|ideal|prioridade|seria bom|de prefer/i.test(normalized);

  const stripped = stripMatches(query, [
    location,
    rooms,
    baths,
    price.min,
    price.max,
    area.min,
    area.max,
    propertyType,
    offerType,
    ...features.hard,
    ...features.soft,
  ]);
  const semanticText = stripped
    .replace(/\b\d+[\d.,]*\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const mustHaveFeatures = isPreference ? [] : features.hard;
  const niceToHaveFeatures = isPreference ? features.hard : [];
  niceToHaveFeatures.push(...features.soft);

  return {
    filters: {
      location: location ? location.charAt(0).toUpperCase() + location.slice(1) : undefined,
      priceMin: price.min,
      priceMax: price.max,
      rooms,
      baths,
      areaMin: area.min,
      areaMax: area.max,
      offerType,
      propertyType,
      status: "ACTIVE",
    },
    semanticText,
    mustHaveFeatures: Array.from(new Set(mustHaveFeatures)),
    niceToHaveFeatures: Array.from(new Set(niceToHaveFeatures)),
    sort: "relevance",
    debug: {
      extractedTokens: {
        location,
        price,
        rooms,
        baths,
        area,
        propertyType,
        offerType,
        features,
        semanticText,
      },
    },
  };
};

export const PARSER_EXAMPLES = [
  {
    input: "T2 perto do metro no Porto até 300k",
    output: {
      filters: { location: "Porto", rooms: 2, priceMax: 300000 },
      mustHaveFeatures: ["metro"],
    },
  },
  {
    input: "apartamento com varanda e elevador, 2 quartos, Lisboa",
    output: {
      filters: { location: "Lisboa", rooms: 2, propertyType: "apartamento" },
      mustHaveFeatures: ["varanda", "elevador"],
    },
  },
  {
    input: "moradia para arrendar 3 banhos 120 m2 braga",
    output: {
      filters: { location: "Braga", baths: 3, areaMin: 120, offerType: "Arrendamento" },
    },
  },
];
