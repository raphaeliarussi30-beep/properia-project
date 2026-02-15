import { prisma } from "@/lib/prisma";
import type { ListingView } from "@/types/listings";
import {
  generateEmbedding,
  searchListingsByEmbeddingWithScore,
} from "@/services/embeddingsService";

export type ListingRecord = {
  id: string;
  slug: string | null;
  advertiserId: string | null;
  organizationId: string | null;
  title: string;
  location: string;
  address: string;
  price: number;
  details: string;
  description: string;
  rooms: number;
  baths: number;
  area: number;
  yearBuilt: number | null;
  floor: number | null;
  condoFee: number | null;
  imi: number | null;
  energy: string | null;
  tags: string[];
  features: string[];
  images: string[];
  latitude: number;
  longitude: number;
  status: string;
  offerType: string;
  propertyType: string | null;
  featured: boolean;
  createdAt: Date;
  viewCount: number;
  advertiser?: {
    name: string | null;
    phone: string | null;
    image: string | null;
    availabilityStart?: string | null;
    availabilityEnd?: string | null;
    availabilityDuration?: number | null;
  } | null;
  assignedAgent?: {
    organizationMemberships: Array<{
      organization: { name: string; logoUrl: string | null };
    }>;
  } | null;
  organization?: {
    name: string;
    logoUrl: string | null;
  } | null;
  priceHistory?: Array<{ price: number; createdAt: Date }>;
  signals?: {
    v: number;
    r: number;
    nr: number;
    m: number;
    b: number;
    k: number;
    ba: number;
    os: number;
    iq: number;
    c: number;
  } | null;
  poiSummary?: {
    v: number;
    mt: number;
    sc: number;
    sp: number;
    pk1: number;
    rs1: number;
  } | null;
};

const defaultAgent = {
  name: "Equipe ProperIA",
  phone: "+351 210 000 000",
  responseTime: "Em media 45 min",
  image: null as string | null,
};

const defaultAvailability = {
  start: "09:00",
  end: "19:00",
  duration: 60,
};

const formatCurrency = (value: number) => {
  const formatted = new Intl.NumberFormat("pt-PT", {
    maximumFractionDigits: 0,
  }).format(value);
  return `€ ${formatted}`;
};

const formatFee = (value: number | null, suffix: string) => {
  if (value === null || Number.isNaN(value)) return null;
  return `${formatCurrency(value)} / ${suffix}`;
};

const formatDetails = (rooms: number, baths: number, area: number) =>
  `${rooms} quartos • ${baths} wc • ${area} m2`;

const normalizeLogoUrl = (value: string | null) => {
  if (!value) return null;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (value.startsWith("/")) return value;
  return `/${value}`;
};

const cityKeywords = [
  "rio de janeiro",
  "lisboa",
  "porto",
  "braga",
  "cascais",
  "setubal",
  "faro",
  "coimbra",
  "aveiro",
  "leiria",
  "viseu",
  "viana",
  "guimaraes",
  "guimarães",
  "sintra",
  "almada",
  "oeiras",
  "matosinhos",
  "gaia",
];

const keywordAliases = [
  { key: "garagem", aliases: ["garagem", "estacionamento", "box"] },
  { key: "piscina", aliases: ["piscina", "piscinas"] },
  { key: "aquecimento", aliases: ["aquecimento", "aquecida", "caldeira"] },
  {
    key: "ar condicionado",
    aliases: ["ar condicionado", "ar-condicionado", "a/c", "ac"],
  },
  { key: "varanda", aliases: ["varanda", "terraço", "terraco", "sacada"] },
  { key: "elevador", aliases: ["elevador", "ascensor"] },
  { key: "mobilado", aliases: ["mobilado", "mobiliado"] },
  { key: "jardim", aliases: ["jardim", "quintal"] },
  { key: "vista mar", aliases: ["vista mar", "vista para o mar"] },
  { key: "vista rio", aliases: ["vista rio", "vista para o rio"] },
  { key: "metro", aliases: ["metro", "metrô", "estacao", "estação"] },
  { key: "renovado", aliases: ["renovado", "remodelado", "reformado"] },
  { key: "novo", aliases: ["novo", "nova construcao", "nova construção"] },
  { key: "duplex", aliases: ["duplex"] },
  { key: "penthouse", aliases: ["penthouse"] },
  { key: "moradia", aliases: ["moradia", "villa", "vivenda"] },
  { key: "apartamento", aliases: ["apartamento", "apto"] },
  { key: "loft", aliases: ["loft"] },
];

function parseNumberWithSuffix(input: string) {
  const cleaned = input.replace(",", ".").toLowerCase();
  const value = Number(cleaned.replace(/[^\d.]/g, ""));
  if (Number.isNaN(value)) return null;
  if (cleaned.includes("m")) return Math.round(value * 1_000_000);
  if (cleaned.includes("k")) return Math.round(value * 1_000);
  return Math.round(value);
}

export type SearchQuery = {
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  rooms?: number;
  baths?: number;
  minArea?: number;
  maxArea?: number;
  keywords: string[];
  propertyTypes?: string[];
  intent?: "arrendar" | "comprar";
  ambience?: "quiet" | "nightlife";
  setting?: "nature" | "central";
};

type FacetCount = {
  value: string;
  count: number;
};

type FacetNumberCount = {
  value: number;
  count: number;
};

export type ListingFacets = {
  cities: FacetCount[];
  rooms: FacetNumberCount[];
  offerTypes: FacetCount[];
  features: FacetCount[];
  tags: FacetCount[];
  price: {
    min: number | null;
    max: number | null;
  };
};

const ambienceKeywords = {
  quiet: [
    "tranquilo",
    "tranquila",
    "sossegado",
    "sossegada",
    "calmo",
    "calma",
    "silencioso",
    "silenciosa",
    "paz",
    "relax",
    "natureza",
    "residencial",
    "zona tranquila",
    "zona calma",
    "ambiente tranquilo",
  ],
  nightlife: [
    "vida noturna",
    "vida nocturna",
    "noturno",
    "noturna",
    "noturnas",
    "badalado",
    "badalada",
    "agitado",
    "agitada",
    "movimento",
    "centro",
    "central",
    "boemia",
    "boémia",
    "bares",
    "restaurantes",
    "festa",
  ],
};

const settingKeywords = {
  nature: [
    "natureza",
    "verde",
    "parque",
    "parques",
    "jardim",
    "jardins",
    "campo",
    "rural",
    "serra",
    "rio",
    "praia",
    "mar",
    "zona verde",
  ],
  central: [
    "centro",
    "central",
    "centro da cidade",
    "downtown",
    "baixa",
    "cais",
    "historic",
    "histórico",
    "comercio",
    "comércio",
    "movimento",
  ],
};

function includesAny(text: string, items: string[]) {
  return items.some((item) => text.includes(item));
}

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const exactStopwords = new Set([
  "em",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "para",
  "por",
  "com",
  "ate",
  "até",
  "no",
  "na",
  "nos",
  "nas",
  "um",
  "uma",
  "e",
  "ou",
]);

const extractExactTerms = (input: string) => {
  const normalized = normalizeText(input);
  const rawTerms = normalized.split(/[^a-z0-9]+/).filter(Boolean);
  const terms = new Set<string>();
  rawTerms.forEach((term) => {
    if (exactStopwords.has(term)) return;
    if (/^t\d+$/.test(term)) {
      terms.add(term);
      return;
    }
    if (term.length >= 3) {
      terms.add(term);
    }
  });
  return Array.from(terms);
};

const propertyTypeTerms = new Set([
  "estudio",
  "studio",
  "t0",
  "apartamento",
  "moradia",
  "loft",
  "duplex",
  "penthouse",
]);

const propertyTypeMap: Record<string, string> = {
  estudio: "Estúdio",
  studio: "Estúdio",
  t0: "Estúdio",
  apartamento: "Apartamento",
  moradia: "Moradia",
  loft: "Loft",
  duplex: "Duplex",
  penthouse: "Penthouse",
};

const extractPropertyTypeTerms = (input: string) => {
  const normalized = normalizeText(input);
  const terms = new Set<string>();
  normalized.split(/[^a-z0-9]+/).forEach((term) => {
    if (propertyTypeTerms.has(term)) terms.add(term);
  });
  return Array.from(terms)
    .map((term) => propertyTypeMap[term] ?? term)
    .filter(Boolean);
};

function detectAmbience(lower: string): SearchQuery["ambience"] {
  const hasQuiet = includesAny(lower, ambienceKeywords.quiet);
  const hasNightlife = includesAny(lower, ambienceKeywords.nightlife);
  if (hasQuiet && !hasNightlife) return "quiet";
  if (hasNightlife && !hasQuiet) return "nightlife";
  return undefined;
}

function detectSetting(lower: string): SearchQuery["setting"] {
  const hasNature = includesAny(lower, settingKeywords.nature);
  const hasCentral = includesAny(lower, settingKeywords.central);
  if (hasNature && !hasCentral) return "nature";
  if (hasCentral && !hasNature) return "central";
  return undefined;
}

export function parseSearchQuery(query: string): SearchQuery {
  const lower = query.toLowerCase();
  const keywords: string[] = [];
  let city: string | undefined;
  let intent: SearchQuery["intent"];
  const propertyTypes = extractPropertyTypeTerms(query);

  for (const name of cityKeywords) {
    if (lower.includes(name)) {
      city = name;
      break;
    }
  }

  if (/\b(arrendar|alugar|arrendamento)\b/.test(lower)) {
    intent = "arrendar";
  }
  if (/\b(comprar|compra|vender|venda)\b/.test(lower)) {
    intent = "comprar";
  }

  for (const entry of keywordAliases) {
    if (entry.aliases.some((alias) => lower.includes(alias))) {
      keywords.push(entry.key);
    }
  }

  const roomsMatch = lower.match(/\bt\s?(\d)\+?\b/);
  const roomsTextMatch = lower.match(/(\d+)\s?quartos?/);
  const roomsValue = roomsMatch
    ? Number(roomsMatch[1])
    : roomsTextMatch
      ? Number(roomsTextMatch[1])
      : null;

  const bathsMatch = lower.match(/(\d+)\s?(wc|casas? de banho)/);
  const baths = bathsMatch ? Number(bathsMatch[1]) : undefined;

  const areaMatch = lower.match(/(\d+)\s?m2/);
  const minAreaMatch = lower.match(/(?:min|desde|a partir de)\s?(\d+)\s?m2/);
  const maxAreaMatch = lower.match(/(?:max|ate|até)\s?(\d+)\s?m2/);

  const betweenPriceMatch = lower.match(
    /entre\s+([\d.,]+\s?[km]?)\s+e\s+([\d.,]+\s?[km]?)/i
  );
  const maxPriceMatch = lower.match(
    /(até|ate|max|máximo|maximo|no maximo|no máximo)\s+([\d.,]+\s?[km]?)/i
  );
  const minPriceMatch = lower.match(
    /(desde|min|mínimo|minimo|a partir de)\s+([\d.,]+\s?[km]?)/i
  );

  let minPrice: number | undefined;
  let maxPrice: number | undefined;

  if (betweenPriceMatch) {
    minPrice = parseNumberWithSuffix(betweenPriceMatch[1]) ?? undefined;
    maxPrice = parseNumberWithSuffix(betweenPriceMatch[2]) ?? undefined;
  } else {
    if (minPriceMatch) {
      minPrice = parseNumberWithSuffix(minPriceMatch[2]) ?? undefined;
    }
    if (maxPriceMatch) {
      maxPrice = parseNumberWithSuffix(maxPriceMatch[2]) ?? undefined;
    }
  }

  const hasPriceHint =
    /€/.test(lower) ||
    /\d+\s?[km]/.test(lower) ||
    /\bmil\b/.test(lower) ||
    /milh[ãa]o/.test(lower) ||
    /milh[õo]es/.test(lower);

  if (!minPrice && !maxPrice && (!roomsValue || hasPriceHint)) {
    const loosePrice = lower.match(/€?\s?([\d.,]+\s?[km]?)/i);
    if (loosePrice) {
      maxPrice = parseNumberWithSuffix(loosePrice[1]) ?? undefined;
    }
  }

  return {
    city,
    minPrice,
    maxPrice,
    rooms: roomsValue ?? undefined,
    baths,
    minArea: minAreaMatch
      ? Number(minAreaMatch[1])
      : areaMatch
        ? Number(areaMatch[1])
        : undefined,
    maxArea: maxAreaMatch ? Number(maxAreaMatch[1]) : undefined,
    keywords,
    propertyTypes: propertyTypes.length ? propertyTypes : undefined,
    intent,
    ambience: detectAmbience(lower),
    setting: detectSetting(lower),
  };
}

const cityStopWords = new Set([
  "com",
  "sem",
  "até",
  "ate",
  "no",
  "na",
  "nos",
  "nas",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "por",
  "para",
  "t0",
  "t1",
  "t2",
  "t3",
  "t4",
  "t5",
  "quarto",
  "quartos",
  "wc",
  "m2",
  "€",
  "eur",
  "euro",
  "euros",
  "varanda",
  "vista",
  "garagem",
  "piscina",
]);

const extractCityCandidates = (query: string) => {
  const cleaned = query
    .toLowerCase()
    .replace(/[.,;:!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  const words = cleaned.split(" ");
  const candidates: string[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    if (["em", "no", "na", "nos", "nas"].includes(word)) {
      const parts: string[] = [];
      for (let j = i + 1; j < Math.min(words.length, i + 6); j += 1) {
        const token = words[j];
        if (!token || cityStopWords.has(token) || /\d/.test(token)) break;
        parts.push(token);
      }
      if (parts.length) {
        candidates.push(parts.join(" "));
      }
    }
  }
  const unique = Array.from(new Set(candidates));
  return unique.sort((a, b) => b.length - a.length).slice(0, 5);
};

const resolveCityFromQuery = async (query: string) => {
  const candidates = extractCityCandidates(query);
  if (!candidates.length) return { city: undefined, requested: false };
  for (const candidate of candidates) {
    const count = await prisma.listing.count({
      where: {
        location: { contains: candidate, mode: "insensitive" },
      },
    });
    if (count > 0) {
      return { city: candidate, requested: true, found: true };
    }
  }
  return { city: candidates[0], requested: true, found: false };
};

const buildFacetEntries = (map: Map<string, number>, limit = 8): FacetCount[] =>
  Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
    .slice(0, limit);

const buildFacetNumberEntries = (
  map: Map<number, number>,
  limit = 6
): FacetNumberCount[] =>
  Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value - b.value)
    .slice(0, limit);

const buildFacetsFromListings = (
  listings: Array<
    Pick<
      ListingRecord,
      "rooms" | "location" | "offerType" | "features" | "tags" | "price"
    >
  >
): ListingFacets => {
  const cityCounts = new Map<string, number>();
  const roomCounts = new Map<number, number>();
  const offerTypeCounts = new Map<string, number>();
  const featureCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  let minPrice: number | null = null;
  let maxPrice: number | null = null;

  const increment = (map: Map<string, number>, value: string) => {
    if (!value) return;
    map.set(value, (map.get(value) ?? 0) + 1);
  };

  const incrementNumber = (map: Map<number, number>, value: number) => {
    if (!Number.isFinite(value)) return;
    map.set(value, (map.get(value) ?? 0) + 1);
  };

  listings.forEach((listing) => {
    const city = listing.location.split(",")[0]?.trim();
    if (city) increment(cityCounts, city);
    if (listing.rooms) incrementNumber(roomCounts, listing.rooms);
    if (listing.offerType) increment(offerTypeCounts, listing.offerType);
    if (Array.isArray(listing.features)) {
      listing.features.forEach((feature) => increment(featureCounts, feature));
    }
    if (Array.isArray(listing.tags)) {
      listing.tags.forEach((tag) => increment(tagCounts, tag));
    }
    if (Number.isFinite(listing.price)) {
      minPrice = minPrice === null ? listing.price : Math.min(minPrice, listing.price);
      maxPrice = maxPrice === null ? listing.price : Math.max(maxPrice, listing.price);
    }
  });

  return {
    cities: buildFacetEntries(cityCounts, 10),
    rooms: buildFacetNumberEntries(roomCounts, 6),
    offerTypes: buildFacetEntries(offerTypeCounts, 4),
    features: buildFacetEntries(featureCounts, 10),
    tags: buildFacetEntries(tagCounts, 10),
    price: {
      min: minPrice,
      max: maxPrice,
    },
  };
};

function scoreListing(listing: ListingRecord, parsed: SearchQuery, rawQuery = "") {
  let score = 50;
  const listingText = normalizeText(
    [
      listing.title,
      listing.description,
      listing.details,
      listing.location,
      listing.address,
      listing.tags.join(" "),
      listing.features.join(" "),
    ]
      .join(" ")
  );
  const queryText = normalizeText(rawQuery);

  const mustMatchRules: Array<{ key: string; patterns: RegExp[] }> = [
    { key: "luz natural", patterns: [/luz natural/i, /luminos[ao]/i, /ensolarad[ao]/i] },
    { key: "vista mar", patterns: [/vista mar/i, /vista para o mar/i] },
    { key: "vista rio", patterns: [/vista rio/i, /vista para o rio/i] },
    { key: "varanda", patterns: [/varanda/i, /terra[çc]o/i, /sacada/i] },
  ];
  const missingMusts = mustMatchRules.filter((rule) => {
    const requested = rule.patterns.some((pattern) => pattern.test(queryText));
    if (!requested) return false;
    const present = rule.patterns.some((pattern) => pattern.test(listingText));
    return !present;
  });
  if (missingMusts.length) {
    score -= missingMusts.length * 20;
    score = Math.min(score, 54);
  }
  const text = listingText;
  const hasQuiet = includesAny(text, ambienceKeywords.quiet);
  const hasNightlife = includesAny(text, ambienceKeywords.nightlife);
  const hasNature = includesAny(text, settingKeywords.nature);
  const hasCentral = includesAny(text, settingKeywords.central);

  if (parsed.city) {
    if (listing.location.toLowerCase().includes(parsed.city)) {
      score += 18;
    } else {
      score -= 12;
    }
  }

  if (parsed.rooms) {
    if (listing.rooms === parsed.rooms) {
      score += 18;
    } else {
      score -= 8;
    }
  }

  if (parsed.baths) {
    if (listing.baths >= parsed.baths) {
      score += 12;
    } else {
      score -= 6;
    }
  }

  if (parsed.minArea) {
    if (listing.area >= parsed.minArea) {
      score += 10;
    } else {
      score -= 6;
    }
  }

  if (parsed.maxArea) {
    if (listing.area <= parsed.maxArea) {
      score += 8;
    } else {
      score -= 5;
    }
  }

  if (parsed.minPrice || parsed.maxPrice) {
    if (
      (parsed.minPrice ? listing.price >= parsed.minPrice : true) &&
      (parsed.maxPrice ? listing.price <= parsed.maxPrice : true)
    ) {
      score += 18;
    } else {
      score -= 14;
    }
  }

  if (parsed.intent) {
    if (text.includes(parsed.intent)) {
      score += 10;
    } else {
      score -= 6;
    }
  }

  if (parsed.ambience === "quiet") {
    if (hasQuiet) score += 3;
    if (hasNightlife) score -= 4;
  }
  if (parsed.ambience === "nightlife") {
    if (hasNightlife) score += 3;
    if (hasQuiet) score -= 4;
  }

  if (parsed.setting === "nature") {
    if (hasNature) score += 3;
    if (hasCentral) score -= 4;
  }
  if (parsed.setting === "central") {
    if (hasCentral) score += 3;
    if (hasNature) score -= 4;
  }

  for (const keyword of parsed.keywords) {
    if (text.includes(keyword)) {
      score += 5;
    } else {
      score -= 2;
    }
  }

  const tokens = queryTokens(parsed);
  for (const token of tokens) {
    if (text.includes(token)) {
      score += 0.5;
    }
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

function queryTokens(parsed: SearchQuery) {
  const tokens = new Set<string>();
  if (parsed.city) tokens.add(parsed.city);
  parsed.keywords.forEach((keyword) => tokens.add(keyword));
  if (parsed.intent) tokens.add(parsed.intent);
  return Array.from(tokens);
}

export function mapListingToView(
  listing: ListingRecord,
  matchScore?: number,
  isFavorited?: boolean
): ListingView {
  const agent = listing.advertiser
    ? {
        name: listing.advertiser.name ?? defaultAgent.name,
        phone: listing.advertiser.phone ?? defaultAgent.phone,
        responseTime: defaultAgent.responseTime,
        image: listing.advertiser.image ?? null,
      }
    : defaultAgent;
  const availability = listing.advertiser
    ? {
        start: listing.advertiser.availabilityStart ?? defaultAvailability.start,
        end: listing.advertiser.availabilityEnd ?? defaultAvailability.end,
        duration:
          listing.advertiser.availabilityDuration ??
          defaultAvailability.duration,
      }
    : defaultAvailability;
  const organization =
    listing.organization ??
    listing.assignedAgent?.organizationMemberships?.[0]?.organization ??
    null;
  return {
    id: listing.id,
    slug: listing.slug,
    advertiserId: listing.advertiserId,
    organizationId: listing.organizationId,
    title: listing.title,
    location: listing.location,
    address: listing.address,
    price: formatCurrency(listing.price),
    details: formatDetails(listing.rooms, listing.baths, listing.area),
    description: listing.description,
    aiEmbeddingText: listing.aiEmbeddingText ?? null,
    images: listing.images,
    tags: listing.tags,
    features: listing.features,
    coordinates: [listing.longitude, listing.latitude],
    yearBuilt: listing.yearBuilt,
    floor: listing.floor,
    condoFee: formatFee(listing.condoFee, "mes"),
    imi: formatFee(listing.imi, "ano"),
    energy: listing.energy,
    status: listing.status,
    offerType: listing.offerType,
    propertyType: listing.propertyType ?? null,
    featured: listing.featured,
    viewCount: listing.viewCount,
    matchScore,
    isFavorited,
    agent,
    availability,
    organization: organization
      ? {
          name: organization.name,
          logoUrl: normalizeLogoUrl(organization.logoUrl),
        }
      : undefined,
    priceHistory: listing.priceHistory
      ? listing.priceHistory.map((item) => ({
          price: item.price,
          createdAt: item.createdAt.toISOString(),
        }))
      : undefined,
    signals: listing.signals ?? null,
    poiSummary: listing.poiSummary ?? null,
  };
}

type ListingFilters = {
  city?: string | string[];
  minPrice?: number;
  maxPrice?: number;
  rooms?: number[];
  keywords?: string[];
  preferences?: string[];
  query?: string;
  page?: number;
  limit?: number;
  userId?: string;
  useSemanticSearch?: boolean;
  applySemanticFilter?: boolean;
  sort?: "relevance" | "price_asc" | "price_desc" | "newest";
};

export async function listListings(filters: ListingFilters = {}): Promise<{
  listings: ListingView[];
  total: number;
  parsedFilters: SearchQuery | null;
  facets: ListingFacets | null;
  semanticFailed: boolean;
  semanticUsed: boolean;
  searchMode: "hard" | "semantic" | "hybrid" | "none";
}> {
  const {
    city,
    minPrice,
    maxPrice,
    rooms,
    keywords,
    preferences,
    query,
    page = 1,
    limit = 12,
    userId,
    useSemanticSearch = true,
    applySemanticFilter = true,
    sort = "relevance",
  } = filters;

  const preferenceText = preferences?.length
    ? `preferencial ${preferences.join(" ")}`
    : "";
  const semanticQuery = [query, preferenceText].filter(Boolean).join(" ");
  let parsedQuery = semanticQuery ? parseSearchQuery(semanticQuery) : null;
  const cityResolution =
    !city && !parsedQuery?.city && query
      ? await resolveCityFromQuery(query)
      : null;
  if (cityResolution?.requested && !cityResolution.found) {
    if (parsedQuery) {
      parsedQuery = { ...parsedQuery, city: cityResolution.city };
    }
    return {
      total: 0,
      listings: [],
      parsedFilters: parsedQuery,
      facets: buildFacetsFromListings([]),
    };
  }
  if (cityResolution?.city && parsedQuery) {
    parsedQuery = { ...parsedQuery, city: cityResolution.city };
  }
  const resolvedCity = city ?? parsedQuery?.city ?? cityResolution?.city;
  const resolvedCities = Array.isArray(resolvedCity)
    ? resolvedCity
    : resolvedCity
      ? [resolvedCity]
      : [];
  let resolvedMinPrice =
    minPrice !== undefined || parsedQuery?.minPrice !== undefined
      ? Math.max(minPrice ?? 0, parsedQuery?.minPrice ?? 0)
      : undefined;
  let resolvedMaxPrice =
    maxPrice !== undefined || parsedQuery?.maxPrice !== undefined
      ? Math.min(
          maxPrice ?? Number.MAX_SAFE_INTEGER,
          parsedQuery?.maxPrice ?? Number.MAX_SAFE_INTEGER
        )
      : undefined;
  if (
    resolvedMinPrice !== undefined &&
    resolvedMaxPrice !== undefined &&
    resolvedMinPrice > resolvedMaxPrice
  ) {
    resolvedMaxPrice = undefined;
  }
  const resolvedRooms =
    rooms && rooms.length
      ? rooms
      : parsedQuery?.rooms
        ? [parsedQuery.rooms]
        : undefined;
  const resolvedPropertyTypes =
    parsedQuery?.propertyTypes && parsedQuery.propertyTypes.length
      ? parsedQuery.propertyTypes
      : undefined;
  const resolvedOfferType =
    parsedQuery?.intent === "comprar"
      ? "Venda"
      : parsedQuery?.intent === "arrendar"
        ? "Arrendamento"
        : undefined;

  const hasHardFilters =
    resolvedCities.length > 0 ||
    resolvedOfferType !== undefined ||
    resolvedMinPrice !== undefined ||
    resolvedMaxPrice !== undefined ||
    (resolvedRooms?.length ?? 0) > 0 ||
    parsedQuery?.baths !== undefined ||
    parsedQuery?.minArea !== undefined ||
    parsedQuery?.maxArea !== undefined ||
    (keywords?.length ?? 0) > 0 ||
    (resolvedPropertyTypes?.length ?? 0) > 0;
  let semanticFailed = false;
  let semanticAttempted = false;
  const shouldFilterBySemantic =
    useSemanticSearch && applySemanticFilter && !hasHardFilters;
  let semanticIds: string[] | null = null;
  const semanticScores = new Map<string, number>();
  if (semanticQuery && useSemanticSearch) {
    semanticAttempted = true;
    try {
      const embedding = await generateEmbedding(semanticQuery);
      const semanticResults = await searchListingsByEmbeddingWithScore(
        embedding,
        200
      );
      if (semanticResults.length) {
        semanticIds = semanticResults.map((item) => item.listingId);
        semanticResults.forEach((item) => {
          semanticScores.set(item.listingId, item.score);
        });
      }
    } catch {
      semanticFailed = true;
      semanticAttempted = false;
      semanticIds = null;
    }
  }
  const shouldRankSemantically =
    sort === "relevance" && semanticScores.size > 0 && !semanticFailed;
  const semanticUsed =
    Boolean(semanticQuery) &&
    useSemanticSearch &&
    !semanticFailed &&
    ((shouldFilterBySemantic && (semanticIds?.length ?? 0) > 0) ||
      shouldRankSemantically);
  const searchMode = semanticAttempted
    ? hasHardFilters
      ? "hybrid"
      : "semantic"
    : hasHardFilters
      ? "hard"
      : "none";

  const keywordFilters =
    keywords && keywords.length
      ? {
          AND: keywords.map((keyword) => ({
            OR: [{ features: { has: keyword } }, { tags: { has: keyword } }],
          })),
        }
      : {};

  const buildWhere = (ids: string[] | null) => ({
    ...(resolvedCities.length
      ? {
          OR: resolvedCities.map((cityName) => ({
            location: {
              contains: cityName,
              mode: "insensitive" as const,
            },
          })),
        }
      : {}),
    ...(ids && ids.length ? { id: { in: ids } } : {}),
    ...(resolvedOfferType ? { offerType: resolvedOfferType } : {}),
    ...(resolvedMinPrice ? { price: { gte: resolvedMinPrice } } : {}),
    ...(resolvedMaxPrice ? { price: { lte: resolvedMaxPrice } } : {}),
    ...(parsedQuery?.baths ? { baths: { gte: parsedQuery.baths } } : {}),
    ...(parsedQuery?.minArea ? { area: { gte: parsedQuery.minArea } } : {}),
    ...(parsedQuery?.maxArea ? { area: { lte: parsedQuery.maxArea } } : {}),
    ...(resolvedRooms && resolvedRooms.length
      ? {
          rooms: {
            in: resolvedRooms,
          },
        }
      : {}),
    ...(resolvedPropertyTypes && resolvedPropertyTypes.length
      ? {
          propertyType: { in: resolvedPropertyTypes },
        }
      : {}),
    ...keywordFilters,
  });

  let where = buildWhere(
    shouldFilterBySemantic && !semanticFailed ? semanticIds : null
  );

  if (!parsedQuery && !shouldRankSemantically) {
    const orderBy =
      sort === "price_asc"
        ? { price: "asc" }
        : sort === "price_desc"
          ? { price: "desc" }
          : { createdAt: "desc" };
    let [total, listings] = await Promise.all([
      prisma.listing.count({ where }),
      prisma.listing.findMany({
        where,
        include: {
          advertiser: {
            select: {
              name: true,
              phone: true,
              image: true,
              availabilityStart: true,
              availabilityEnd: true,
              availabilityDuration: true,
            },
          },
          assignedAgent: {
            select: {
              organizationMemberships: {
                select: {
                  organization: { select: { name: true, logoUrl: true } },
                },
              },
            },
          },
          organization: { select: { name: true, logoUrl: true } },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    if (!total && semanticIds?.length && shouldFilterBySemantic) {
      semanticIds = null;
      semanticScores.clear();
      where = buildWhere(null);
      [total, listings] = await Promise.all([
        prisma.listing.count({ where }),
        prisma.listing.findMany({
          where,
          include: {
            advertiser: {
              select: {
                name: true,
                phone: true,
                image: true,
                availabilityStart: true,
                availabilityEnd: true,
                availabilityDuration: true,
              },
            },
            assignedAgent: {
              select: {
                organizationMemberships: {
                  select: {
                    organization: { select: { name: true, logoUrl: true } },
                  },
                },
              },
            },
            organization: { select: { name: true, logoUrl: true } },
          },
          orderBy,
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);
    }

    const favoriteModel = (prisma as { favorite?: typeof prisma.favorite }).favorite;
    const favoriteIds =
      userId && listings.length && favoriteModel
        ? new Set(
            (
              await favoriteModel.findMany({
                where: { userId, listingId: { in: listings.map((item) => item.id) } },
                select: { listingId: true },
              })
            ).map((item) => item.listingId)
          )
        : new Set<string>();
    const normalized = listings.map((listing) => {
      const score = semanticScores.get(listing.id);
      return mapListingToView(
        listing as ListingRecord,
        score !== undefined ? Math.round(score * 100) : undefined,
        favoriteIds.has(listing.id)
      );
    });
    if (semanticIds?.length && sort === "relevance") {
      normalized.sort(
        (a, b) => (semanticScores.get(b.id) ?? 0) - (semanticScores.get(a.id) ?? 0)
      );
    }
    const facetListings = await prisma.listing.findMany({
      where,
      select: {
        rooms: true,
        location: true,
        offerType: true,
        features: true,
        tags: true,
        price: true,
      },
    });
  return {
    total,
    listings: normalized,
    parsedFilters: parsedQuery,
    facets: buildFacetsFromListings(facetListings as ListingRecord[]),
    semanticFailed,
    semanticUsed,
    searchMode,
  };
  }

  const RANKING_LIMIT = 500;
  let allListings = await prisma.listing.findMany({
    where,
    include: {
      advertiser: {
        select: {
          name: true,
          phone: true,
          image: true,
          availabilityStart: true,
          availabilityEnd: true,
          availabilityDuration: true,
        },
      },
      assignedAgent: {
        select: {
          organizationMemberships: {
            select: {
              organization: { select: { name: true, logoUrl: true } },
            },
          },
        },
      },
      organization: { select: { name: true, logoUrl: true } },
    },
    orderBy: { createdAt: "desc" },
    take: RANKING_LIMIT,
  });
  if (!allListings.length && semanticIds?.length) {
    semanticIds = null;
    semanticScores.clear();
    where = buildWhere(semanticIds);
    allListings = await prisma.listing.findMany({
      where,
      include: {
        advertiser: {
          select: {
            name: true,
            phone: true,
            image: true,
            availabilityStart: true,
            availabilityEnd: true,
            availabilityDuration: true,
          },
        },
        assignedAgent: {
          select: {
            organizationMemberships: {
              select: {
                organization: { select: { name: true, logoUrl: true } },
              },
            },
          },
        },
        organization: { select: { name: true, logoUrl: true } },
      },
      orderBy: { createdAt: "desc" },
      take: RANKING_LIMIT,
    });
  }
  const favoriteModel = (prisma as { favorite?: typeof prisma.favorite }).favorite;
  const favoriteIds =
    userId && allListings.length && favoriteModel
      ? new Set(
          (
            await favoriteModel.findMany({
              where: { userId, listingId: { in: allListings.map((item) => item.id) } },
              select: { listingId: true },
            })
          ).map((item) => item.listingId)
        )
      : new Set<string>();
  const exactTerms = query ? extractExactTerms(query) : [];
  const typeTerms = query ? extractPropertyTypeTerms(query) : [];
  const ranked = allListings.map((listing) => {
    const semanticScore = semanticScores.get(listing.id) ?? 0;
    const heuristicScore = parsedQuery
      ? scoreListing(listing as ListingRecord, parsedQuery, semanticQuery)
      : 50;
    const baseScore = semanticScores.size
      ? semanticScore * 100 * 0.6 + heuristicScore * 0.4
      : heuristicScore;
    const text = normalizeText(
      [
        listing.title,
        listing.description,
        listing.details,
        listing.location,
        listing.address,
        listing.tags.join(" "),
        listing.features.join(" "),
      ]
        .filter(Boolean)
        .join(" ")
    );
    const exactMatch = exactTerms.length
      ? exactTerms.some((term) => text.includes(term))
      : false;
    const normalizedType = listing.propertyType
      ? normalizeText(listing.propertyType)
      : null;
    const typeMatch = typeTerms.length
      ? typeTerms.some((term) =>
          normalizedType ? normalizedType.includes(term) : text.includes(term)
        )
      : true;
    const adjustedScore =
      typeTerms.length && !typeMatch ? baseScore - 15 : baseScore;
    return { listing, score: baseScore, baseScore, adjustedScore, exactMatch, typeMatch };
  });
  ranked.sort((a, b) => {
    if (exactTerms.length && a.exactMatch !== b.exactMatch) {
      return a.exactMatch ? -1 : 1;
    }
    if (typeTerms.length && a.typeMatch !== b.typeMatch) {
      return a.typeMatch ? -1 : 1;
    }
    if (sort === "price_asc") return a.listing.price - b.listing.price;
    if (sort === "price_desc") return b.listing.price - a.listing.price;
    if (sort === "newest") return b.listing.createdAt.getTime() - a.listing.createdAt.getTime();
    return b.adjustedScore - a.adjustedScore;
  });
  const start = (page - 1) * limit;
  const pageItems = ranked.slice(start, start + limit);

  const facets = buildFacetsFromListings(allListings as ListingRecord[]);
  return {
    total: ranked.length,
    listings: pageItems.map((item) =>
      mapListingToView(
        item.listing as ListingRecord,
        Math.max(0, Math.min(100, Math.round(item.adjustedScore))),
        favoriteIds.has(item.listing.id)
      )
    ),
    parsedFilters: parsedQuery,
    facets,
    semanticFailed,
    semanticUsed,
    searchMode,
  };
}

export async function getListingById(id: string): Promise<ListingView | null> {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      advertiser: {
        select: {
          name: true,
          phone: true,
          image: true,
          availabilityStart: true,
          availabilityEnd: true,
          availabilityDuration: true,
        },
      },
      assignedAgent: {
        select: {
          organizationMemberships: {
            select: {
              organization: { select: { name: true, logoUrl: true } },
            },
          },
        },
      },
      organization: { select: { name: true, logoUrl: true } },
      priceHistory: {
        orderBy: { createdAt: "asc" },
        take: 12,
      },
      signals: true,
      poiSummary: true,
    },
  });
  return listing ? mapListingToView(listing as ListingRecord) : null;
}

export async function incrementListingViewCountUnique(
  id: string,
  viewerKey: string
) {
  const created = await prisma.listingView.createMany({
    data: [{ listingId: id, viewerKey }],
    skipDuplicates: true,
  });

  if (!created.count) {
    return false;
  }

  await prisma.listing.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
    select: { id: true },
  });
  return true;
}

export async function getListingBySlug(
  slug: string
): Promise<ListingView | null> {
  const listing = await prisma.listing.findFirst({
    where: { slug },
    include: {
      advertiser: {
        select: {
          name: true,
          phone: true,
          image: true,
          availabilityStart: true,
          availabilityEnd: true,
          availabilityDuration: true,
        },
      },
      assignedAgent: {
        select: {
          organizationMemberships: {
            select: {
              organization: { select: { name: true, logoUrl: true } },
            },
          },
        },
      },
      organization: { select: { name: true, logoUrl: true } },
      priceHistory: {
        orderBy: { createdAt: "asc" },
        take: 12,
      },
      signals: true,
      poiSummary: true,
    },
  });
  return listing ? mapListingToView(listing as ListingRecord) : null;
}
