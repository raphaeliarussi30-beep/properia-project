import { prisma } from "@/lib/prisma";
import {
  generateEmbedding,
  searchListingsByEmbeddingWithScore,
} from "@/services/embeddingsService";
import { mapListingToView, type ListingRecord } from "@/services/listingsService";

import type { SearchIntent, SearchMode, SearchResult } from "./types";
import { resolveSearchIntent } from "./springIntentClient";
import { analyzePrompt } from "./promptPipeline";
import { logDomainClassification } from "./searchLogging";
import { listings as mockListings } from "@/data/listings";

const HARD_CONFIDENCE_THRESHOLD = 0.75;

// POI ranking tuning
const POI_DISTANCE_DECAY_M = 800;
const POI_MATCH_THRESHOLD = 55;
const POI_PENALTY_IF_MISSING = 12;

const MOCK_MODE = process.env.MOCK_MODE === "true";

const parseWeight = (value: string | undefined, fallback: number) => {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const SCORE_WEIGHTS = {
  semantic: {
    semantic: parseWeight(process.env.SEARCH_WEIGHT_SEMANTIC, 0.6),
    hard: parseWeight(process.env.SEARCH_WEIGHT_HARD, 0),
    intent: parseWeight(process.env.SEARCH_WEIGHT_INTENT, 0.2),
    poi: parseWeight(process.env.SEARCH_WEIGHT_POI, 0.2),
  },
  hybrid: {
    semantic: parseWeight(process.env.SEARCH_WEIGHT_SEMANTIC_HYBRID, 0.35),
    hard: parseWeight(process.env.SEARCH_WEIGHT_HARD_HYBRID, 0.35),
    intent: parseWeight(process.env.SEARCH_WEIGHT_INTENT_HYBRID, 0.15),
    poi: parseWeight(process.env.SEARCH_WEIGHT_POI_HYBRID, 0.15),
  },
};

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const parseMockNumber = (value?: string | number | null) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "number") return value;
  const cleaned = value.replace(/[^\d.,-]/g, "");
  if (!cleaned) return undefined;
  const normalized = cleaned.includes(".")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned.replace(",", ".");
  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const parseMockDetails = (details?: string) => {
  if (!details) return {};
  const roomsMatch = details.match(/(\d+)\s*quartos?/i);
  const bathsMatch = details.match(/(\d+)\s*wc/i);
  const areaMatch = details.match(/(\d+)\s*m/i);
  return {
    rooms: roomsMatch ? Number(roomsMatch[1]) : undefined,
    baths: bathsMatch ? Number(bathsMatch[1]) : undefined,
    area: areaMatch ? Number(areaMatch[1]) : undefined,
  };
};

const buildMockResults = (intent: SearchIntent, limit: number): SearchResult[] => {
  const filters = intent.hardFilters;
  const locationNeedle = filters.location?.text
    ? normalizeText(filters.location.text)
    : null;

  const filtered = mockListings.filter((listing) => {
    if (filters.status && listing.status && listing.status !== filters.status) return false;
    if (locationNeedle) {
      const haystack = normalizeText(`${listing.location} ${listing.address}`);
      if (!haystack.includes(locationNeedle)) return false;
    }
    if (filters.propertyType?.value) {
      const value = filters.propertyType.value.toLowerCase();
      if (!listing.title.toLowerCase().includes(value)) return false;
    }
    if (filters.offerType?.value) {
      if (!listing.title.toLowerCase().includes(filters.offerType.value.toLowerCase()))
        return false;
    }
    const price = parseMockNumber(listing.price) ?? 0;
    if (filters.price?.min && price < filters.price.min) return false;
    if (filters.price?.max && price > filters.price.max) return false;

    const detail = parseMockDetails(listing.details);
    if (filters.rooms?.exact !== undefined && detail.rooms !== undefined) {
      if (detail.rooms !== filters.rooms.exact) return false;
    }
    if (filters.baths?.exact !== undefined && detail.baths !== undefined) {
      if (detail.baths !== filters.baths.exact) return false;
    }
    if (filters.area?.min !== undefined && detail.area !== undefined) {
      if (detail.area < filters.area.min) return false;
    }
    if (filters.area?.max !== undefined && detail.area !== undefined) {
      if (detail.area > filters.area.max) return false;
    }
    return true;
  });

  return filtered.slice(0, limit).map((listing) => ({
    listing: {
      ...listing,
      status: listing.status ?? "ACTIVE",
      offerType: listing.offerType ?? "Arrendamento",
      featured: listing.featured ?? false,
      viewCount: listing.viewCount ?? 0,
    },
    matchScore: 100,
    semanticScore: 0,
    vectorScore: null,
    hardScore: 100,
    intentMatchScore: 100,
    poiSemanticScore: 0,
    reasons: [],
    explanationLabel: "Mock",
    explanationDetail: "Resultados mockados",
  }));
};

const applyIfConfident = (confidence?: number) =>
  typeof confidence === "number" && confidence >= HARD_CONFIDENCE_THRESHOLD;

const buildSemanticQuery = (intent: SearchIntent) => {
  const parts = [intent.semanticQuery];
  intent.softPreferences.forEach((pref) => {
    parts.push(pref.value);
  });
  return parts.filter(Boolean).join(" ");
};

// --------- ✅ CATEGORIAS + ALIASES ----------
type PoiCategory =
  | "playground"
  | "creche"
  | "pharmacy"
  | "health"
  | "school"
  | "bus"
  | "highway"
  | "shopping"
  | "retail"
  | "entertainment"
  | "park"
  | "metro"
  | "gym"
  | "supermarket"
  | "restaurant"
  | "bar"
  | "nightlife";

const CATEGORY_ALIASES: Record<PoiCategory, string[]> = {
  playground: [
    "playground",
    "parquinho",
    "parque infantil",
    "parque para crianças",
    "kids",
    "criancas",
    "crianças",
  ],
  creche: ["creche", "childcare", "daycare", "bercario", "berçário", "infantario", "infantário"],
  pharmacy: ["farmacia", "farmácia", "drogaria", "pharmacy", "pharmacia", "remedio", "remédios", "medicamento", "medicamentos"],
  health: [
    "hospital",
    "clinica",
    "clínica",
    "saude",
    "saúde",
    "health",
    "posto de saude",
    "posto de saúde",
    "centro de saude",
    "centro de saúde",
  ],
  school: ["escola", "escolas", "colegio", "colégio", "creche", "universidade", "faculdade", "school"],
  bus: ["autocarro", "ônibus", "onibus", "bus", "paragem", "ponto de ônibus", "ponto de onibus", "bus stop", "estacao rodoviaria"],
  highway: ["autoestrada", "via rapida", "acesso rapido", "motorway", "rodovia", "estrada principal"],
  shopping: ["shopping", "shopping center", "centro comercial", "mall"],
  retail: ["loja", "lojas", "retail", "comercio", "comércio", "rua comercial"],
  entertainment: ["cinema", "teatro", "entretenimento", "lazer", "entertainment"],
  park: ["parque", "parques", "jardim", "verde", "natureza", "park"],
  metro: ["metro", "metrô", "estacao", "estação", "comboio", "trem", "subway", "train"],
  gym: [
    "academia",
    "academias",
    "ginasio",
    "ginásio",
    "gym",
    "fitness",
    "crossfit",
    "musculacao",
    "musculação",
  ],
  supermarket: ["supermercado", "mercado", "mercearia", "hipermercado", "grocery", "supermarket"],
  restaurant: ["restaurante", "restaurantes", "cafe", "café", "restaurant"],
  bar: ["bar", "bares", "pub", "pubs", "cervejaria", "taverna", "barzinho"],
  nightlife: ["vida noturna", "balada", "discoteca", "nightclub", "boate", "club", "clube"],
};

const INTENT_CATEGORY_BOOSTS: Record<string, Array<{ category: PoiCategory; weight: number }>> = {
  FAMILY: [
    { category: "school", weight: 1.5 },
    { category: "creche", weight: 1.35 },
    { category: "playground", weight: 1.25 },
    { category: "park", weight: 1.2 },
    { category: "supermarket", weight: 1.1 },
    { category: "pharmacy", weight: 1.1 },
    { category: "health", weight: 1.1 },
  ],
  QUIET: [
    { category: "park", weight: 1.2 },
    { category: "bar", weight: 0.8 },
    { category: "nightlife", weight: 0.7 },
  ],
  NIGHTLIFE: [
    { category: "nightlife", weight: 1.4 },
    { category: "bar", weight: 1.2 },
    { category: "restaurant", weight: 1.1 },
  ],
  COMMUTE: [
    { category: "metro", weight: 1.3 },
    { category: "bus", weight: 1.15 },
  ],
  GREEN: [
    { category: "park", weight: 1.3 },
  ],
  SHOPPING: [
    { category: "supermarket", weight: 1.3 },
    { category: "shopping", weight: 1.2 },
    { category: "retail", weight: 1.1 },
  ],
  HEALTHCARE: [
    { category: "pharmacy", weight: 1.25 },
    { category: "health", weight: 1.25 },
  ],
  CAR_FRIENDLY: [
    { category: "highway", weight: 1.35 },
    { category: "bus", weight: 0.95 },
  ],
};

const INTENT_SIGNAL_TERMS: Record<string, string[]> = {
  FAMILY: ["familia", "família", "filho", "filhos", "criancas", "crianças", "escola", "creche"],
  QUIET: ["tranquilo", "tranquila", "sossegado", "sossegada", "silencioso", "pouco barulho", "zona calma"],
  NIGHTLIFE: ["vida noturna", "bares", "bar", "discoteca", "boate", "balada"],
  COMMUTE: ["metro", "estacao", "estação", "comboio", "trem", "autocarro", "onibus"],
  GREEN: ["parques", "parque", "areas verdes", "áreas verdes", "natureza", "jardim"],
  SHOPPING: ["shopping", "supermercado", "mercado", "comercio", "comércio"],
  HEALTHCARE: ["hospital", "farmacia", "farmácia", "clinica", "clínica"],
  CAR_FRIENDLY: ["autoestrada", "via rapida", "acesso rapido", "acesso rápido", "carro"],
};

const detectRequestedCategories = (text: string): PoiCategory[] => {
  const t = normalizeText(text);
  const out: PoiCategory[] = [];
  (Object.keys(CATEGORY_ALIASES) as PoiCategory[]).forEach((cat) => {
    if (CATEGORY_ALIASES[cat].some((a) => t.includes(normalizeText(a)))) out.push(cat);
  });

  const hasAny = (terms: string[]) => terms.some((term) => t.includes(normalizeText(term)));

  const familyAliases = [
    "familia",
    "família",
    "familias",
    "famílias",
    "criancas",
    "crianças",
    "com filhos",
    "com criancas",
    "com crianças",
    "para filhos",
  ];
  const coupleAliases = [
    "casal",
    "para casal",
    "namorados",
    "namorado",
    "namorada",
    "parceiro",
    "parceira",
    "duas pessoas",
    "2 pessoas",
    "a dois",
  ];
  const singleAliases = [
    "solteiro",
    "solteira",
    "sozinho",
    "sozinha",
    "individual",
    "uma pessoa",
    "1 pessoa",
  ];

  const pushCats = (items: PoiCategory[]) => {
    items.forEach((item) => {
      if (!out.includes(item)) out.push(item);
    });
  };

  if (hasAny(familyAliases)) pushCats(["school", "park", "supermarket", "health", "pharmacy"]);
  if (hasAny(coupleAliases)) pushCats(["restaurant", "shopping", "entertainment"]);
  if (hasAny(singleAliases)) pushCats(["restaurant", "entertainment"]);

  return out;
};

const buildCategoryImportance = (text: string, categories: PoiCategory[]) => {
  const normalized = normalizeText(text);
  const weights = new Map<PoiCategory, number>();
  categories.forEach((category) => weights.set(category, 1));

  Object.entries(INTENT_SIGNAL_TERMS).forEach(([intentKey, terms]) => {
    const matchedIntent = terms.some((term) => normalized.includes(normalizeText(term)));
    if (!matchedIntent) return;
    INTENT_CATEGORY_BOOSTS[intentKey]?.forEach(({ category, weight }) => {
      if (!weights.has(category)) return;
      weights.set(category, Math.max(weights.get(category) ?? 1, weight));
    });
  });

  return weights;
};

// ✅ FIX: captura “perto/próximo/junto/ao lado/colado/imediações” + termo
const extractNearPhrases = (raw: string) => {
  const t = normalizeText(raw);

  const re =
    /\b(?:perto|proximo|pr[oó]ximo|junto|colado|ao\s+lado|nas?\s+imedia(?:c|ç)oes)\s+(?:d(?:e|o|a|os|as)|a|ao|aos|as|em)\s+([a-z0-9\s-]{2,60})/g;

  const matches = [...t.matchAll(re)];
  return matches
    .map((m) => (m[1] ?? "").trim())
    .filter(Boolean)
    .map((s) => s.replace(/\b(d[oa]s?|as|os|a|o)\b\s*/g, "").trim())
    .filter((s) => s.length >= 2)
    .filter((s) => !["mim", "eu", "aqui", "ali", "porto", "lisboa"].includes(s));
};

const KNOWN_POI_TERMS = [
  "metro",
  "metrô",
  "estacao",
  "estação",
  "comboio",
  "trem",
  "subway",
  "train",
  "escola",
  "escolas",
  "colegio",
  "colégio",
  "creche",
  "universidade",
  "supermercado",
  "mercado",
  "mercearia",
  "grocery",
  "parque",
  "parques",
  "jardim",
  "verde",
  "natureza",
  "restaurante",
  "restaurantes",
  "cafe",
  "café",
  "bar",
  "vida noturna",
  "noite",
];

const isKnownPoiTerm = (value: string) => {
  const normalized = normalizeText(value);
  return KNOWN_POI_TERMS.some((term) => normalized.includes(normalizeText(term)));
};

// ---------- Hard filters ----------
const buildWhereFromHardFilters = (intent: SearchIntent) => {
  const filters = intent.hardFilters;
  const where: any = {};
  if (filters.status) where.status = filters.status;

  if (filters.offerType && applyIfConfident(filters.offerType.confidence)) {
    where.offerType = filters.offerType.value;
  }

  if (filters.featured && applyIfConfident(filters.featured.confidence)) {
    where.featured = filters.featured.value;
  }

  if (filters.location && applyIfConfident(filters.location.confidence)) {
    where.OR = [
      { location: { contains: filters.location.text, mode: "insensitive" } },
      { address: { contains: filters.location.text, mode: "insensitive" } },
    ];
  }

  if (filters.propertyType && applyIfConfident(filters.propertyType.confidence)) {
    const value = filters.propertyType.value?.trim();
    if (value) where.propertyType = { equals: value, mode: "insensitive" };
  }

  if (filters.price && applyIfConfident(filters.price.confidence)) {
    where.price = {
      ...(filters.price.min !== undefined ? { gte: filters.price.min } : {}),
      ...(filters.price.max !== undefined ? { lte: filters.price.max } : {}),
    };
  }

  if (filters.condoFee && applyIfConfident(filters.condoFee.confidence)) {
    where.condoFee = {
      ...(filters.condoFee.min !== undefined ? { gte: filters.condoFee.min } : {}),
      ...(filters.condoFee.max !== undefined ? { lte: filters.condoFee.max } : {}),
    };
  }

  if (filters.imi && applyIfConfident(filters.imi.confidence)) {
    where.imi = {
      ...(filters.imi.min !== undefined ? { gte: filters.imi.min } : {}),
      ...(filters.imi.max !== undefined ? { lte: filters.imi.max } : {}),
    };
  }

  if (filters.rooms && applyIfConfident(filters.rooms.confidence)) {
    if (filters.rooms.exact !== undefined) {
      const exact = filters.rooms.exact;
      where.AND = [
        ...(where.AND ?? []),
        {
          OR: [
            { rooms: exact },
            { details: { contains: `${exact} quartos`, mode: "insensitive" } },
            { title: { contains: `T${exact}`, mode: "insensitive" } },
          ],
        },
      ];
    } else {
      where.rooms = {
        ...(filters.rooms.min !== undefined ? { gte: filters.rooms.min } : {}),
        ...(filters.rooms.max !== undefined ? { lte: filters.rooms.max } : {}),
      };
    }
  }

  if (filters.baths && applyIfConfident(filters.baths.confidence)) {
    if (filters.baths.exact !== undefined) {
      where.baths = filters.baths.exact;
    } else {
      where.baths = {
        ...(filters.baths.min !== undefined ? { gte: filters.baths.min } : {}),
        ...(filters.baths.max !== undefined ? { lte: filters.baths.max } : {}),
      };
    }
  }

  if (filters.area && applyIfConfident(filters.area.confidence)) {
    where.area = {
      ...(filters.area.min !== undefined ? { gte: filters.area.min } : {}),
      ...(filters.area.max !== undefined ? { lte: filters.area.max } : {}),
    };
  }

  if (filters.floor && applyIfConfident(filters.floor.confidence)) {
    if (filters.floor.exact !== undefined) {
      where.floor = filters.floor.exact;
    } else {
      where.floor = {
        ...(filters.floor.min !== undefined ? { gte: filters.floor.min } : {}),
        ...(filters.floor.max !== undefined ? { lte: filters.floor.max } : {}),
      };
    }
  }

  if (filters.yearBuilt && applyIfConfident(filters.yearBuilt.confidence)) {
    where.yearBuilt = {
      ...(filters.yearBuilt.min !== undefined ? { gte: filters.yearBuilt.min } : {}),
      ...(filters.yearBuilt.max !== undefined ? { lte: filters.yearBuilt.max } : {}),
    };
  }

  if (filters.energy && applyIfConfident(filters.energy.confidence)) {
    if (filters.energy.values?.length) where.energy = { in: filters.energy.values };
  }

  return where;
};

// ---------- scoring helpers ----------
const computeHardScore = (listing: ListingRecord, intent: SearchIntent) => {
  const filters = intent.hardFilters;
  const checks: boolean[] = [];

  const normalizeValue = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const listingFeatures = [...(listing.features ?? []), ...(listing.tags ?? [])].map((item) =>
    normalizeValue(item)
  );

  if (filters.status) checks.push(listing.status === filters.status);

  if (filters.offerType && applyIfConfident(filters.offerType.confidence)) {
    checks.push(listing.offerType === filters.offerType.value);
  }

  if (filters.featured && applyIfConfident(filters.featured.confidence)) {
    checks.push(Boolean(listing.featured) === filters.featured.value);
  }

  if (filters.location && applyIfConfident(filters.location.confidence)) {
    const needle = normalizeText(filters.location.text);
    checks.push(
      normalizeText(listing.location).includes(needle) ||
        normalizeText(listing.address).includes(needle)
    );
  }

  if (filters.propertyType && applyIfConfident(filters.propertyType.confidence)) {
    checks.push(
      (listing.propertyType ?? "").toLowerCase() ===
        (filters.propertyType.value ?? "").toLowerCase()
    );
  }

  if (filters.price && applyIfConfident(filters.price.confidence)) {
    checks.push(
      (filters.price.min ? listing.price >= filters.price.min : true) &&
        (filters.price.max ? listing.price <= filters.price.max : true)
    );
  }

  if (filters.condoFee && applyIfConfident(filters.condoFee.confidence)) {
    checks.push(
      (filters.condoFee.min ? (listing.condoFee ?? 0) >= filters.condoFee.min : true) &&
        (filters.condoFee.max ? (listing.condoFee ?? 0) <= filters.condoFee.max : true)
    );
  }

  if (filters.imi && applyIfConfident(filters.imi.confidence)) {
    checks.push(
      (filters.imi.min ? (listing.imi ?? 0) >= filters.imi.min : true) &&
        (filters.imi.max ? (listing.imi ?? 0) <= filters.imi.max : true)
    );
  }

  if (filters.rooms && applyIfConfident(filters.rooms.confidence)) {
    const match =
      filters.rooms.exact !== undefined
        ? listing.rooms === filters.rooms.exact
        : (filters.rooms.min ? listing.rooms >= filters.rooms.min : true) &&
          (filters.rooms.max ? listing.rooms <= filters.rooms.max : true);
    checks.push(match);
  }

  if (filters.baths && applyIfConfident(filters.baths.confidence)) {
    const match =
      filters.baths.exact !== undefined
        ? listing.baths === filters.baths.exact
        : (filters.baths.min ? listing.baths >= filters.baths.min : true) &&
          (filters.baths.max ? listing.baths <= filters.baths.max : true);
    checks.push(match);
  }

  if (filters.area && applyIfConfident(filters.area.confidence)) {
    checks.push(
      (filters.area.min ? listing.area >= filters.area.min : true) &&
        (filters.area.max ? listing.area <= filters.area.max : true)
    );
  }

  if (filters.floor && applyIfConfident(filters.floor.confidence)) {
    const match =
      filters.floor.exact !== undefined
        ? listing.floor === filters.floor.exact
        : (filters.floor.min ? (listing.floor ?? 0) >= filters.floor.min : true) &&
          (filters.floor.max ? (listing.floor ?? 0) <= filters.floor.max : true);
    checks.push(match);
  }

  if (filters.yearBuilt && applyIfConfident(filters.yearBuilt.confidence)) {
    checks.push(
      (filters.yearBuilt.min ? (listing.yearBuilt ?? 0) >= filters.yearBuilt.min : true) &&
        (filters.yearBuilt.max ? (listing.yearBuilt ?? 0) <= filters.yearBuilt.max : true)
    );
  }

  if (filters.energy && applyIfConfident(filters.energy.confidence)) {
    if (filters.energy.values?.length)
      checks.push(filters.energy.values.includes(listing.energy ?? ""));
  }

  if (filters.features && applyIfConfident(filters.features.confidence)) {
    const desired = (filters.features.values ?? []).map((item) => normalizeValue(item));
    if (desired.length) checks.push(desired.every((item) => listingFeatures.includes(item)));
  }

  if (!checks.length) return 0;
  const matched = checks.filter(Boolean).length;
  return Math.round((matched / checks.length) * 100);
};

const countHardChecks = (intent: SearchIntent) => {
  const filters = intent.hardFilters;
  let count = 0;
  if (filters.status) count += 1;
  if (filters.offerType && applyIfConfident(filters.offerType.confidence)) count += 1;
  if (filters.featured && applyIfConfident(filters.featured.confidence)) count += 1;
  if (filters.location && applyIfConfident(filters.location.confidence)) count += 1;
  if (filters.propertyType && applyIfConfident(filters.propertyType.confidence)) count += 1;
  if (filters.price && applyIfConfident(filters.price.confidence)) count += 1;
  if (filters.condoFee && applyIfConfident(filters.condoFee.confidence)) count += 1;
  if (filters.imi && applyIfConfident(filters.imi.confidence)) count += 1;
  if (filters.rooms && applyIfConfident(filters.rooms.confidence)) count += 1;
  if (filters.baths && applyIfConfident(filters.baths.confidence)) count += 1;
  if (filters.area && applyIfConfident(filters.area.confidence)) count += 1;
  if (filters.floor && applyIfConfident(filters.floor.confidence)) count += 1;
  if (filters.yearBuilt && applyIfConfident(filters.yearBuilt.confidence)) count += 1;
  if (filters.energy && applyIfConfident(filters.energy.confidence)) {
    if (filters.energy.values?.length) count += 1;
  }
  if (filters.features && applyIfConfident(filters.features.confidence)) {
    if (filters.features.values?.length) count += 1;
  }
  return count;
};

// ✅ Intent match considera categorias POI pedidas (por score)
const computeIntentMatchScore = (
  listing: ListingRecord,
  intent: SearchIntent,
  requestedCategories: PoiCategory[],
  categoryPoiScoreMap: Map<PoiCategory, Map<string, number>>,
  categoryImportance: Map<PoiCategory, number>
) => {
  const intentText = normalizeText(
    [
      intent.rawQuery,
      intent.semanticQuery ?? "",
      intent.softPreferences.map((pref) => pref.value).join(" "),
      intent.hardFilters.features?.values?.join(" ") ?? "",
    ]
      .filter(Boolean)
      .join(" ")
  );

  const haystack = normalizeText(
    [listing.tags?.join(" "), listing.features?.join(" "), listing.aiEmbeddingText ?? ""]
      .filter(Boolean)
      .join(" ")
  );

  const poi = listing.poiSummary ?? null;
  const signals = listing.signals ?? null;

  const wantsIntent = (value: string) => intentText.includes(normalizeText(value));
  const matchesListing = (value: string) => haystack.includes(normalizeText(value));
  const cues: Array<{ match: boolean; weight: number }> = [];
  const hasTag = (tag: string) => haystack.includes(tag);

  const hardCount = countHardChecks(intent);
  if (hardCount) {
    const hardScore = computeHardScore(listing, intent);
    cues.push({ match: hardScore === 100, weight: 1.2 });
  }

  intent.softPreferences.forEach((pref) => {
    if (!pref.value) return;

    if (pref.key === "nightlife_intent") {
      const wantsStrong = pref.value === "vida_noturna_forte";
      const tagStrong = hasTag("intenção:vida_noturna_forte");
      const tagModerate = hasTag("intenção:vida_noturna_moderada");
      const match = wantsStrong
        ? tagStrong
        : tagStrong || tagModerate;
      cues.push({ match, weight: 1 });
      return;
    }

    if (pref.key === "urban_lively") {
      const hasUrbanTags =
        hasTag("vibe:urbana_animada") ||
        hasTag("sinonimo:zona_animada") ||
        hasTag("intenção:restaurantes_cafes_") ||
        hasTag("intenção:comercio_dia_a_dia_") ||
        hasTag("intenção:servicos_essenciais_");
      const hasUrbanPoi = Boolean(
        poi &&
          ((poi.rs1 ?? 0) >= 2 ||
            (poi.cf1 ?? 0) >= 2 ||
            (poi.cm !== null && poi.cm <= 900) ||
            (poi.sp !== null && poi.sp <= 900) ||
            (poi.ph !== null && poi.ph <= 900) ||
            (poi.bn !== null && poi.bn <= 900) ||
            (poi.po !== null && poi.po <= 900))
      );
      cues.push({ match: hasUrbanTags || hasUrbanPoi, weight: 1 });
      return;
    }

    cues.push({ match: matchesListing(pref.value), weight: 0.9 });
  });

  const poiMatches: Array<[string[], boolean]> = [
    [
      ["metro", "metrô", "estacao", "estação", "comboio", "trem", "subway", "train"],
      Boolean(poi && poi.mt < 700),
    ],
    [
      ["escola", "escolas", "colégio", "colegio", "creche", "universidade"],
      Boolean(poi && poi.sc < 900),
    ],
    [["supermercado", "mercado", "mercearia", "grocery"], Boolean(poi && poi.sp < 600)],
    [["parque", "parques", "jardim", "verde", "natureza", "campo"], Boolean(poi && poi.pk1 >= 2)],
    [
      ["restaurante", "restaurantes", "cafe", "café", "cafes"],
      Boolean(poi && ((poi.rs1 ?? 0) >= 6 || (poi.cf1 ?? 0) >= 6)),
    ],
    [
      ["vida noturna", "noite", "bar", "bares", "balada", "discoteca", "clube"],
      hasTag("intenção:vida_noturna_forte") || hasTag("intenção:vida_noturna_moderada"),
    ],
  ];

  poiMatches.forEach(([terms, isMatch]) => {
    const requested = terms.some((term) => wantsIntent(term));
    if (requested) cues.push({ match: isMatch, weight: 1 });
  });

  requestedCategories.forEach((cat) => {
    const scoreMap = categoryPoiScoreMap.get(cat);
    const listingScore = scoreMap?.get(listing.id) ?? 0;
    const catWeight = categoryImportance.get(cat) ?? 1;
    cues.push({ match: listingScore >= POI_MATCH_THRESHOLD, weight: catWeight });
  });

  // Signals (mantido)
  if (signals) {
    const confidence = signals.c ?? 0;
    const allowSignal = (score: number, strong = 0.85) =>
      confidence >= 0.5 ? score >= strong : score >= 0.85;

    const signalTerms: Array<[string[], boolean]> = [
      [["iluminado", "bem iluminado", "luz natural", "ensolarado"], allowSignal(signals.b, 0.7)],
      [["moderno", "moderna", "contemporaneo", "contemporâneo"], allowSignal(signals.m, 0.65)],
      [["open space", "cozinha aberta", "cozinha americana"], allowSignal(signals.os, 0.6)],
      [["varanda", "terraço", "terraco", "sacada"], allowSignal(signals.ba, 0.6)],
      [["renovado", "remodelado", "reformado", "novo"], allowSignal(signals.r, 0.75)],
      [["precisa de obras", "obras", "reforma", "remodelar"], allowSignal(signals.nr, 0.7)],
    ];

    signalTerms.forEach(([terms, isMatch]) => {
      const requested = terms.some((term) => wantsIntent(term));
      if (requested) cues.push({ match: isMatch, weight: 0.9 });
    });
  }

  if (!cues.length) return 0;
  const totalWeight = cues.reduce((sum, cue) => sum + cue.weight, 0);
  const matchedWeight = cues.reduce((sum, cue) => (cue.match ? sum + cue.weight : sum), 0);
  return totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;
};

// ---------- POI search functions ----------
const searchListingsByPoiEmbedding = async (query: string, limit = 50) => {
  const embedding = await generateEmbedding(query);
  const vectorLiteral = `[${embedding.join(",")}]`;
  const rows = await prisma.$queryRawUnsafe<
    Array<{ listingId: string; score: number; minDistance: number; poi_names: string[] | null }>
  >(
    `
    WITH top_pois AS (
      SELECT id
      FROM poi
      ORDER BY embedding <-> $1::vector
      LIMIT 50
    ),
    scored AS (
      SELECT
        lp.listing_id AS "listingId",
        MAX(exp(-lp.distance_m / ${POI_DISTANCE_DECAY_M}.0)) AS score,
        MIN(lp.distance_m) AS "minDistance",
        ARRAY_AGG(p.name ORDER BY lp.distance_m ASC) AS poi_names
      FROM listing_poi lp
      JOIN top_pois tp ON tp.id = lp.poi_id
      JOIN poi p ON p.id = lp.poi_id
      GROUP BY lp.listing_id
    )
    SELECT "listingId", score, "minDistance", poi_names
    FROM scored
    ORDER BY score DESC
    LIMIT $2
  `,
    vectorLiteral,
    limit
  );

  return rows.map((row) => ({
    listingId: row.listingId,
    score: Math.max(0, Math.min(1, row.score)),
    minDistance: row.minDistance,
    poiNames: Array.isArray(row.poi_names) ? row.poi_names : [],
  }));
};

const searchListingsByPoiName = async (term: string, limit = 50) => {
  const needle = `%${term}%`;
  const rows = await prisma.$queryRawUnsafe<
    Array<{ listingId: string; minDistance: number; poi_names: string[] | null }>
  >(
    `
    SELECT
      lp.listing_id AS "listingId",
      MIN(lp.distance_m) AS "minDistance",
      ARRAY_AGG(p.name ORDER BY lp.distance_m ASC) AS poi_names
    FROM listing_poi lp
    JOIN poi p ON p.id = lp.poi_id
    WHERE p.name ILIKE $1 OR p.tags::text ILIKE $1
    GROUP BY lp.listing_id
    ORDER BY "minDistance" ASC
    LIMIT $2
  `,
    needle,
    limit
  );

  return rows.map((row) => ({
    listingId: row.listingId,
    minDistance: row.minDistance,
    poiNames: Array.isArray(row.poi_names) ? row.poi_names : [],
  }));
};

const searchListingsByPoiCategory = async (category: PoiCategory, limit = 80) => {
  const rows = await prisma.$queryRawUnsafe<
    Array<{
      listingId: string;
      minDistance: number;
      poi_names: string[] | null;
      poi_items: Array<{ name: string; distance: number }> | null;
    }>
  >(
    `
    SELECT
      lp.listing_id AS "listingId",
      MIN(lp.distance_m) AS "minDistance",
      ARRAY_AGG(p.name ORDER BY lp.distance_m ASC) AS poi_names,
      ARRAY_AGG(
        jsonb_build_object('name', p.name, 'distance', lp.distance_m)
        ORDER BY lp.distance_m ASC
      ) AS poi_items
    FROM listing_poi lp
    JOIN poi p ON p.id = lp.poi_id
    WHERE p.category = $1
    GROUP BY lp.listing_id
    ORDER BY "minDistance" ASC
    LIMIT $2
  `,
    category,
    limit
  );

  return rows.map((row) => ({
    listingId: row.listingId,
    minDistance: row.minDistance,
    poiNames: Array.isArray(row.poi_names) ? row.poi_names : [],
    poiItems: Array.isArray(row.poi_items) ? row.poi_items : [],
  }));
};

const POI_REASON_LABELS: Record<PoiCategory, string> = {
  playground: "Playground perto",
  creche: "Creche por perto",
  pharmacy: "Farmácia próxima",
  health: "Saúde próxima",
  school: "Escolas por perto",
  bus: "Paragens por perto",
  highway: "Acesso rodoviário fácil",
  shopping: "Shopping próximo",
  retail: "Comércio próximo",
  entertainment: "Lazer por perto",
  park: "Parques/áreas verdes",
  metro: "Metro/estação próxima",
  gym: "Ginásio próximo",
  supermarket: "Supermercado próximo",
  restaurant: "Restaurantes por perto",
  bar: "Bares por perto",
  nightlife: "Vida noturna por perto",
};

const computeWeightedPoiScore = (
  listingId: string,
  requestedCategories: PoiCategory[],
  categoryPoiScoreMap: Map<PoiCategory, Map<string, number>>,
  categoryImportance: Map<PoiCategory, number>
) => {
  if (!requestedCategories.length) return 0;
  let weightedSum = 0;
  let weightTotal = 0;
  requestedCategories.forEach((category) => {
    const weight = categoryImportance.get(category) ?? 1;
    const score = categoryPoiScoreMap.get(category)?.get(listingId) ?? 0;
    weightedSum += score * weight;
    weightTotal += weight;
  });
  return weightTotal > 0 ? Math.round(weightedSum / weightTotal) : 0;
};

const buildReasons = (
  listing: ListingRecord,
  intent: SearchIntent,
  semanticScore: number,
  options?: {
    requestedCategories?: PoiCategory[];
    poiMatchesByCategory?: Record<string, Array<{ name: string; distance: number }>>;
  }
) => {
  const reasons: string[] = [];
  const filters = intent.hardFilters;
  if (filters.location?.text) reasons.push(`✅ ${filters.location.text}`);
  if (filters.rooms?.exact !== undefined) reasons.push(`✅ T${filters.rooms.exact}`);
  if (filters.price?.max) reasons.push(`✅ Até €${filters.price.max}`);
  if (filters.propertyType?.value) reasons.push(`✅ ${filters.propertyType.value}`);
  if (filters.offerType?.value) reasons.push(`✅ ${filters.offerType.value}`);
  if (filters.features?.values?.length) {
    filters.features.values.slice(0, 2).forEach((value) => reasons.push(`✅ ${value}`));
  }
  if (filters.area?.min || filters.area?.max) reasons.push("✅ Área");

  if (reasons.length < 5) {
    const softMatches = intent.softPreferences
      .filter((pref) => {
        const text = normalizeText(
          [listing.tags?.join(" "), listing.features?.join(" "), listing.aiEmbeddingText ?? ""]
            .filter(Boolean)
            .join(" ")
        );
        return text.includes(normalizeText(pref.value));
      })
      .slice(0, 2)
      .map((pref) => `⭐ ${pref.value}`);
    reasons.push(...softMatches);
  }

  if (!reasons.length && semanticScore >= 60) reasons.push("⭐ Correspondência semântica");

  const requestedCategories = options?.requestedCategories ?? [];
  const poiByCategory = options?.poiMatchesByCategory ?? {};
  if (reasons.length < 5 && requestedCategories.length) {
    requestedCategories.forEach((category) => {
      if (reasons.length >= 5) return;
      const items = poiByCategory[category];
      if (!Array.isArray(items) || !items.length) return;
      const closest = [...items].sort((a, b) => a.distance - b.distance)[0];
      const label = POI_REASON_LABELS[category] ?? `POI: ${category}`;
      if (Number.isFinite(closest?.distance)) {
        reasons.push(`📍 ${label} (${Math.round(closest.distance)}m)`);
      } else {
        reasons.push(`📍 ${label}`);
      }
    });
  }

  return reasons.slice(0, 5);
};

const buildExplanation = (mode: SearchMode, finalScore: number) => {
  if (mode === "hard") {
    return { label: "Bate com seus filtros", detail: "Este imóvel corresponde aos filtros definidos." };
  }
  if (mode === "semantic") {
    if (finalScore >= 80) {
      return { label: "Muito parecido com o que você descreveu", detail: "A descrição do imóvel é muito próxima do seu pedido." };
    }
    if (finalScore >= 60) {
      return { label: "Parecido com o seu perfil", detail: "Este imóvel combina com partes importantes do seu pedido." };
    }
    return { label: "Relacionado (exploratório)", detail: "Este imóvel tem alguma semelhança com o seu pedido." };
  }
  if (finalScore >= 80) return { label: "Bate com filtros + descrição", detail: "Cumpre os filtros e é muito parecido com o que você descreveu." };
  if (finalScore >= 60) return { label: "Bate com filtros e parte da descrição", detail: "Cumpre os filtros e combina com parte da sua descrição." };
  return { label: "Bate com filtros (descrição menos parecida)", detail: "Cumpre os filtros, mas a descrição é menos semelhante." };
};

const normalizeSearchMode = (mode: SearchMode, intent: SearchIntent) => {
  if (mode !== "auto") return mode;
  const hardCount = Object.values(intent.hardFilters).filter(Boolean).length;
  if (!hardCount && intent.softPreferences.length) return "semantic";
  return "hybrid";
};

const vectorSearchListings = async (query: string, topK: number) => {
  const embedding = await generateEmbedding(query);
  return searchListingsByEmbeddingWithScore(embedding, topK);
};

const listingInclude = {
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
        select: { organization: { select: { name: true, logoUrl: true } } },
      },
    },
  },
  organization: { select: { name: true, logoUrl: true } },
  signals: true,
  poiSummary: true,
} satisfies Parameters<typeof prisma.listing.findMany>[0]["include"];

const fallbackListings = async (limit = 12) =>
  prisma.listing.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: listingInclude,
  });

export async function searchListings(params: {
  q: string;
  mode?: SearchMode;
  page?: number;
  limit?: number;
  explicitFilters?: {
    city?: string[];
    minPrice?: number;
    maxPrice?: number;
    rooms?: number[];
    keywords?: string[];
    preferences?: string[];
    status?: string;
    featured?: boolean;
    propertyType?: string;
    offerType?: string;
    baths?: number;
    minArea?: number;
    maxArea?: number;
    floor?: number;
    yearBuilt?: number;
    energy?: string;
    condoFeeMin?: number;
    condoFeeMax?: number;
    imiMin?: number;
    imiMax?: number;
    features?: string[];
  };
}) {
  const { q, mode = "auto", page = 1, limit = 12, explicitFilters } = params;
  const hasExplicitFilters = Boolean(
    explicitFilters &&
      Object.values(explicitFilters).some((value) => {
        if (Array.isArray(value)) return value.length > 0;
        return value !== undefined && value !== null && value !== "";
      })
  );

  const promptAnalysis = analyzePrompt(q);
  await logDomainClassification({
    queryText: q,
    domain: promptAnalysis.domain,
    language: promptAnalysis.language,
  });

  const {
    intent,
    needsClarification: needsClarificationFromParser,
    parserSource,
    parserStatus,
    parserMessage,
  } = await resolveSearchIntent(q);
  const hardOrderBy = [{ featured: "desc" }, { createdAt: "desc" }] as const;
  const parserDebug = {
    source: parserSource,
    status: parserStatus ?? null,
    message: parserMessage ?? null,
  };

  if (MOCK_MODE) {
    const results = buildMockResults(intent, limit);
    return {
      intent,
      mode: "hard" as SearchMode,
      results,
      domain: "real_estate",
      blocked: false,
      needsClarification: needsClarificationFromParser,
      language: promptAnalysis.language,
      normalizedQuery: promptAnalysis.normalized,
      debugQuery: { type: "mock", take: limit, parser: parserDebug },
    };
  }

  if (
    promptAnalysis.blocked ||
    (promptAnalysis.domain === "non_domain" && !hasExplicitFilters)
  ) {
    return {
      intent,
      mode: "hard" as SearchMode,
      results: [] as SearchResult[],
      domain: promptAnalysis.domain,
      blocked: promptAnalysis.blocked,
      needsClarification: promptAnalysis.needsClarification || needsClarificationFromParser,
      language: promptAnalysis.language,
      normalizedQuery: promptAnalysis.normalized,
      debugQuery: { type: "blocked", parser: parserDebug },
    };
  }

  const clampInt4 = (value?: number) => {
    if (value === undefined) return undefined;
    if (!Number.isFinite(value)) return undefined;
    return Math.min(Math.max(0, Math.round(value)), 2_147_483_647);
  };

  // explicit filters -> intent
  if (explicitFilters?.city?.length) {
    intent.hardFilters.location = { text: explicitFilters.city.join(", "), confidence: 1 };
    intent.debug.notes.push("location explicit");
  }
  if (explicitFilters?.minPrice !== undefined || explicitFilters?.maxPrice !== undefined) {
    intent.hardFilters.price = {
      min: clampInt4(explicitFilters.minPrice),
      max: clampInt4(explicitFilters.maxPrice),
      confidence: 1,
    };
    intent.debug.notes.push("price explicit");
  }
  if (explicitFilters?.rooms?.length) {
    intent.hardFilters.rooms = { exact: explicitFilters.rooms[0], confidence: 1 };
    intent.debug.notes.push("rooms explicit");
  }
  if (explicitFilters?.baths !== undefined) {
    intent.hardFilters.baths = { exact: explicitFilters.baths, confidence: 1 };
    intent.debug.notes.push("baths explicit");
  }
  if (explicitFilters?.minArea !== undefined || explicitFilters?.maxArea !== undefined) {
    intent.hardFilters.area = {
      min: clampInt4(explicitFilters.minArea),
      max: clampInt4(explicitFilters.maxArea),
      confidence: 1,
    };
    intent.debug.notes.push("area explicit");
  }
  if (explicitFilters?.floor !== undefined) {
    intent.hardFilters.floor = { exact: explicitFilters.floor, confidence: 1 };
    intent.debug.notes.push("floor explicit");
  }
  if (explicitFilters?.yearBuilt !== undefined) {
    const year = clampInt4(explicitFilters.yearBuilt);
    intent.hardFilters.yearBuilt = { min: year, max: year, confidence: 1 };
    intent.debug.notes.push("yearBuilt explicit");
  }
  if (explicitFilters?.energy) {
    intent.hardFilters.energy = { values: [explicitFilters.energy], confidence: 1 };
    intent.debug.notes.push("energy explicit");
  }
  if (explicitFilters?.condoFeeMin !== undefined || explicitFilters?.condoFeeMax !== undefined) {
    intent.hardFilters.condoFee = {
      min: clampInt4(explicitFilters.condoFeeMin),
      max: clampInt4(explicitFilters.condoFeeMax),
      confidence: 1,
    };
    intent.debug.notes.push("condoFee explicit");
  }
  if (explicitFilters?.imiMin !== undefined || explicitFilters?.imiMax !== undefined) {
    intent.hardFilters.imi = {
      min: clampInt4(explicitFilters.imiMin),
      max: clampInt4(explicitFilters.imiMax),
      confidence: 1,
    };
    intent.debug.notes.push("imi explicit");
  }
  if (explicitFilters?.features?.length) {
    intent.hardFilters.features = { values: explicitFilters.features, confidence: 1 };
    intent.debug.notes.push("features explicit");
  }
  if (explicitFilters?.propertyType) {
    intent.hardFilters.propertyType = {
      value: explicitFilters.propertyType.toLowerCase(),
      confidence: 1,
    };
    intent.debug.notes.push("propertyType explicit");
  }
  if (explicitFilters?.offerType) {
    intent.hardFilters.offerType = { value: explicitFilters.offerType, confidence: 1 };
    intent.debug.notes.push("offerType explicit");
  }
  if (explicitFilters?.status) {
    intent.hardFilters.status = explicitFilters.status;
    intent.debug.notes.push("status explicit");
  }
  if (explicitFilters?.featured !== undefined) {
    intent.hardFilters.featured = { value: explicitFilters.featured, confidence: 1 };
    intent.debug.notes.push("featured explicit");
  }
  if (explicitFilters?.keywords?.length) {
    explicitFilters.keywords.forEach((keyword) =>
      intent.softPreferences.push({ key: "keyword", value: keyword, weight: 0.7 })
    );
    intent.debug.notes.push("keywords explicit");
  }
  if (explicitFilters?.preferences?.length) {
    explicitFilters.preferences.forEach((pref) =>
      intent.softPreferences.push({ key: "preference", value: pref, weight: 0.6 })
    );
    intent.debug.notes.push("preferences explicit");
  }

  let resolvedMode = normalizeSearchMode(mode, intent);
  if (intent.softPreferences.length === 0 && countHardChecks(intent) > 0) {
    resolvedMode = "hard";
  }

  const where = buildWhereFromHardFilters(intent);
  const skip = (page - 1) * limit;

  // --------- ✅ Detecta categorias pedidas ----------
  const nearPhrases = extractNearPhrases(intent.rawQuery ?? "");
  const requestedCategoriesFromNear = detectRequestedCategories(nearPhrases.join(" "));
  const requestedCategoriesFromAllText = detectRequestedCategories(
    [intent.rawQuery, intent.semanticQuery ?? "", intent.softPreferences.map((p) => p.value).join(" ")]
      .filter(Boolean)
      .join(" ")
  );

  const requestedCategories = Array.from(
    new Set<PoiCategory>([...requestedCategoriesFromNear, ...requestedCategoriesFromAllText])
  );
  const categoryImportance = buildCategoryImportance(
    [intent.rawQuery, intent.semanticQuery, intent.softPreferences.map((p) => p.value).join(" ")]
      .filter(Boolean)
      .join(" "),
    requestedCategories
  );

  // --------- ✅ Mapas de score por categoria e matches por listing ----------
  const categoryPoiScoreMap = new Map<PoiCategory, Map<string, number>>();
  const poiMatchesMap = new Map<string, Set<string>>();
  const poiMatchesByCategory = new Map<
    string,
    Map<PoiCategory, Array<{ name: string; distance: number }>>
  >();

  if (requestedCategories.length) {
    for (const category of requestedCategories) {
      const scoreMap = new Map<string, number>();
      const rows = await searchListingsByPoiCategory(category, 120);

      rows.forEach((row) => {
        const distanceScore = Math.exp(-(row.minDistance ?? 9_999) / POI_DISTANCE_DECAY_M);
        const score100 = Math.max(0, Math.min(100, Math.round(distanceScore * 100)));
        scoreMap.set(row.listingId, Math.max(scoreMap.get(row.listingId) ?? 0, score100));

        if (row.poiNames?.length) {
          const existing = poiMatchesMap.get(row.listingId) ?? new Set<string>();
          row.poiNames.forEach((name) => {
            if (existing.size < 4) existing.add(name);
          });
          if (existing.size) poiMatchesMap.set(row.listingId, existing);
        }

        const byCategory =
          poiMatchesByCategory.get(row.listingId) ??
          new Map<PoiCategory, Array<{ name: string; distance: number }>>();

        const list = byCategory.get(category) ?? [];
        if (row.poiItems?.length) {
          row.poiItems.forEach((item) => {
            if (list.length < 4) list.push({ name: item.name, distance: item.distance ?? 0 });
          });
        } else if (row.poiNames?.length) {
          row.poiNames.forEach((name) => {
            if (list.length < 4) list.push({ name, distance: row.minDistance ?? 0 });
          });
        }
        if (list.length) {
          byCategory.set(category, list);
          poiMatchesByCategory.set(row.listingId, byCategory);
        }
      });

      categoryPoiScoreMap.set(category, scoreMap);
    }
  }

  // Termos POI livres
  const poiIntentTerms = intent.softPreferences
    .filter((pref) => pref.key === "poi")
    .map((pref) => pref.value)
    .filter(Boolean);

  nearPhrases.forEach((p) => poiIntentTerms.push(p));

  const unknownPoiTerms = poiIntentTerms.filter((term) => !isKnownPoiTerm(term));
  const poiSemanticScoreMap = new Map<string, number>();

  if (unknownPoiTerms.length) {
    for (const term of unknownPoiTerms) {
      try {
        const nameMatches = await searchListingsByPoiName(term, 50);
        nameMatches.forEach((row) => {
          const distanceScore = Math.exp(-(row.minDistance ?? 9_999) / POI_DISTANCE_DECAY_M);
          const score100 = Math.max(0, Math.min(100, Math.round(distanceScore * 100)));
          poiSemanticScoreMap.set(row.listingId, Math.max(poiSemanticScoreMap.get(row.listingId) ?? 0, score100));

          if (row.poiNames?.length) {
            const existing = poiMatchesMap.get(row.listingId) ?? new Set<string>();
            row.poiNames.forEach((name) => {
              if (existing.size < 4) existing.add(name);
            });
            if (existing.size) poiMatchesMap.set(row.listingId, existing);
          }
        });

        const results = await searchListingsByPoiEmbedding(term, 50);
        results.forEach((row) => {
          const score100 = Math.max(0, Math.min(100, Math.round(row.score * 100)));
          poiSemanticScoreMap.set(row.listingId, Math.max(poiSemanticScoreMap.get(row.listingId) ?? 0, score100));

          if (row.poiNames?.length) {
            const existing = poiMatchesMap.get(row.listingId) ?? new Set<string>();
            row.poiNames.forEach((name) => {
              if (existing.size < 4) existing.add(name);
            });
            if (existing.size) poiMatchesMap.set(row.listingId, existing);
          }
        });
      } catch {
        // ignore
      }
    }
  }

  const wantsPoi = requestedCategories.length > 0 || poiIntentTerms.length > 0;
  const hasRequestedPoi = (listingId: string) =>
    requestedCategories.some((cat) => (categoryPoiScoreMap.get(cat)?.get(listingId) ?? 0) >= POI_MATCH_THRESHOLD);

  const buildHardResults = (listings: ListingRecord[]) =>
    listings.map((listing) => {
      const hardScore = computeHardScore(listing, intent);

      const bestCategoryPoiScore = requestedCategories.reduce((best, cat) => {
        const score = categoryPoiScoreMap.get(cat)?.get(listing.id) ?? 0;
        return Math.max(best, score);
      }, 0);
      const weightedPoiScore = computeWeightedPoiScore(
        listing.id,
        requestedCategories,
        categoryPoiScoreMap,
        categoryImportance
      );

      const intentMatchScore = computeIntentMatchScore(
        listing,
        intent,
        requestedCategories,
        categoryPoiScoreMap,
        categoryImportance
      );

      const poiSemanticScore = requestedCategories.length
        ? Math.max(weightedPoiScore, bestCategoryPoiScore)
        : poiSemanticScoreMap.get(listing.id) ?? 0;

      const poiMatches = poiMatchesMap.get(listing.id)
        ? Array.from(poiMatchesMap.get(listing.id) ?? []).slice(0, 3)
        : undefined;

      const poiMatchesByCat = poiMatchesByCategory.get(listing.id);
      const poiMatchesByCategoryView = poiMatchesByCat ? Object.fromEntries(poiMatchesByCat) : undefined;

      const semanticScore = Math.max(poiSemanticScore, bestCategoryPoiScore, weightedPoiScore);
      const reasons = buildReasons(listing, intent, 0, {
        requestedCategories,
        poiMatchesByCategory: poiMatchesByCategoryView,
      });
      const explanation = buildExplanation("hard", hardScore);
      const view = mapListingToView(listing, hardScore);

      return {
        listing: { ...view, poiMatchesByCategory: poiMatchesByCategoryView },
        matchScore: hardScore,
        semanticScore,
        vectorScore: null,
        hardScore,
        intentMatchScore,
        poiSemanticScore: semanticScore,
        poiMatches,
        poiMatchesByCategory: poiMatchesByCategoryView,
        reasons,
        explanationLabel: explanation.label,
        explanationDetail: explanation.detail,
      } satisfies SearchResult;
    });

  // ---------- HARD MODE ----------
  if (resolvedMode === "hard") {
    let listings = await prisma.listing.findMany({
      where,
      orderBy: hardOrderBy,
      skip,
      take: limit,
      include: listingInclude,
    });

    if (intent.hardFilters.features && applyIfConfident(intent.hardFilters.features.confidence)) {
      const desired = (intent.hardFilters.features.values ?? []).map((item) => normalizeText(item));
      if (desired.length) {
        listings = listings.filter((listing) => {
          const pool = [...(listing.features ?? []), ...(listing.tags ?? [])].map((item) => normalizeText(item));
          return desired.every((item) => pool.includes(item));
        });
      }
    }

    const results = buildHardResults(listings);

    results.sort((a, b) => {
      if (requestedCategories.length > 0) {
        const aHas = hasRequestedPoi(a.listing.id);
        const bHas = hasRequestedPoi(b.listing.id);
        if (aHas !== bHas) return aHas ? -1 : 1;
      }
      const intentDiff = (b.intentMatchScore ?? 0) - (a.intentMatchScore ?? 0);
      if (intentDiff !== 0) return intentDiff;

      if (wantsPoi) {
        const poiDiff = (b.poiSemanticScore ?? 0) - (a.poiSemanticScore ?? 0);
        if (poiDiff !== 0) return poiDiff;
      }

      return b.matchScore - a.matchScore;
    });

    return {
      intent,
      mode: resolvedMode,
      results,
      domain: promptAnalysis.domain,
      blocked: promptAnalysis.blocked,
      needsClarification: promptAnalysis.needsClarification || needsClarificationFromParser,
      language: promptAnalysis.language,
      normalizedQuery: promptAnalysis.normalized,
      debugQuery: {
        type: "prisma.findMany",
        where,
        orderBy: hardOrderBy,
        skip,
        take: limit,
        include: "listingInclude",
        parser: parserDebug,
      },
    };
  }

  // ---------- SEMANTIC / HYBRID ----------
  const semanticQuery = buildSemanticQuery(intent);

  let semanticResults: Array<{ listingId: string; score: number }> = [];
  try {
    semanticResults = await vectorSearchListings(
      semanticQuery,
      resolvedMode === "hybrid" ? 400 : 200
    );
  } catch {
    semanticResults = [];
  }

  if (!semanticResults.length) {
    let listings = await prisma.listing.findMany({
      where,
      orderBy: hardOrderBy,
      skip,
      take: limit,
      include: listingInclude,
    });

    if (intent.hardFilters.features && applyIfConfident(intent.hardFilters.features.confidence)) {
      const desired = (intent.hardFilters.features.values ?? []).map((item) => normalizeText(item));
      if (desired.length) {
        listings = listings.filter((listing) => {
          const pool = [...(listing.features ?? []), ...(listing.tags ?? [])].map((item) => normalizeText(item));
          return desired.every((item) => pool.includes(item));
        });
      }
    }

    const results = buildHardResults(listings);
    return {
      intent,
      mode: "hard" as SearchMode,
      results,
      domain: promptAnalysis.domain,
      blocked: promptAnalysis.blocked,
      needsClarification: promptAnalysis.needsClarification || needsClarificationFromParser,
      language: promptAnalysis.language,
      normalizedQuery: promptAnalysis.normalized,
      debugQuery: { type: "fallback_to_hard", parser: parserDebug },
    };
  }

  const semanticIds = semanticResults.map((item) => item.listingId);

  // ✅ CRITICAL FIX: candidate set MUST be the vector topK
  let listings = await prisma.listing.findMany({
    where: {
      ...where,
      id: { in: semanticIds },
    },
    include: listingInclude,
  });

  const semanticDebugQuery = {
    type: "prisma.findMany",
    where: { ...where, id: { in: semanticIds } },
    include: "listingInclude",
    semanticIdsCount: semanticIds.length,
  };

  // ✅ HYBRID: enforce hard match after pulling semantic candidates
  if (resolvedMode === "hybrid") {
    const hardChecks = countHardChecks(intent);
    listings = listings.filter((listing) => {
      const hardScore = computeHardScore(listing, intent);
      if (!hardChecks) return hardScore > 0;
      return hardScore === 100;
    });

    if (!listings.length) {
      return {
        intent,
        mode: resolvedMode,
        results: [] as SearchResult[],
        domain: promptAnalysis.domain,
        blocked: promptAnalysis.blocked,
        needsClarification: promptAnalysis.needsClarification || needsClarificationFromParser,
        language: promptAnalysis.language,
        normalizedQuery: promptAnalysis.normalized,
        debugQuery: { type: "hybrid_filtered_empty", parser: parserDebug },
      };
    }
  }

  // ✅ Keep vector ranking order
  const semanticRank = new Map<string, number>();
  semanticIds.forEach((id, idx) => semanticRank.set(id, idx));
  listings.sort((a, b) => (semanticRank.get(a.id) ?? 9e9) - (semanticRank.get(b.id) ?? 9e9));

  const semanticScoreMap = new Map(semanticResults.map((item) => [item.listingId, item.score]));

  const scored = listings.map((listing) => {
    const vectorScore = semanticScoreMap.get(listing.id) ?? 0;
    const semanticScore = Math.round(vectorScore * 100);

    const bestCategoryPoiScore = requestedCategories.reduce((best, cat) => {
      const score = categoryPoiScoreMap.get(cat)?.get(listing.id) ?? 0;
      return Math.max(best, score);
    }, 0);
    const weightedPoiScore = computeWeightedPoiScore(
      listing.id,
      requestedCategories,
      categoryPoiScoreMap,
      categoryImportance
    );

    const poiSemanticScore = requestedCategories.length
      ? Math.max(weightedPoiScore, bestCategoryPoiScore)
      : poiSemanticScoreMap.get(listing.id) ?? 0;

    const poiMatches = poiMatchesMap.get(listing.id)
      ? Array.from(poiMatchesMap.get(listing.id) ?? []).slice(0, 3)
      : undefined;

    const poiMatchesByCat = poiMatchesByCategory.get(listing.id);
    const poiMatchesByCategoryView = poiMatchesByCat ? Object.fromEntries(poiMatchesByCat) : undefined;

    const semanticComposite = Math.max(
      semanticScore,
      poiSemanticScore,
      bestCategoryPoiScore,
      weightedPoiScore
    );

    const hardScore = computeHardScore(listing, intent);
    const intentMatchScore = computeIntentMatchScore(
      listing,
      intent,
      requestedCategories,
      categoryPoiScoreMap,
      categoryImportance
    );

    const missingAnyRequested =
      requestedCategories.length > 0 &&
      requestedCategories.every((cat) => (categoryPoiScoreMap.get(cat)?.get(listing.id) ?? 0) < POI_MATCH_THRESHOLD);

    const poiPenalty = missingAnyRequested ? POI_PENALTY_IF_MISSING : 0;

    const weights = resolvedMode === "semantic" ? SCORE_WEIGHTS.semantic : SCORE_WEIGHTS.hybrid;
    const poiScore = wantsPoi ? Math.max(bestCategoryPoiScore, poiSemanticScore, weightedPoiScore) : 0;

    const weightSum = weights.semantic + weights.hard + weights.intent + (wantsPoi ? weights.poi : 0);
    const weightedRaw =
      semanticScore * weights.semantic +
      hardScore * weights.hard +
      intentMatchScore * weights.intent +
      poiScore * (wantsPoi ? weights.poi : 0);

    const weightedScore = weightSum > 0 ? weightedRaw / weightSum : weightedRaw;
    const finalScore = Math.min(100, Math.max(0, Math.round(weightedScore) - poiPenalty));

    const reasons = buildReasons(listing, intent, semanticScore, {
      requestedCategories,
      poiMatchesByCategory: poiMatchesByCategoryView,
    });
    const explanation = buildExplanation(resolvedMode, finalScore);
    const view = mapListingToView(listing, finalScore);

    return {
      listing: { ...view, poiMatchesByCategory: poiMatchesByCategoryView },
      matchScore: finalScore,
      semanticScore: semanticComposite,
      vectorScore,
      hardScore,
      intentMatchScore,
      poiSemanticScore: Math.max(poiSemanticScore, bestCategoryPoiScore),
      poiMatches,
      poiMatchesByCategory: poiMatchesByCategoryView,
      reasons,
      explanationLabel: explanation.label,
      explanationDetail: explanation.detail,
    } satisfies SearchResult;
  });

  scored.sort((a, b) => {
    if (requestedCategories.length > 0) {
      const aHas = hasRequestedPoi(a.listing.id);
      const bHas = hasRequestedPoi(b.listing.id);
      if (aHas !== bHas) return aHas ? -1 : 1;
    }
    const intentDiff = (b.intentMatchScore ?? 0) - (a.intentMatchScore ?? 0);
    if (intentDiff !== 0) return intentDiff;

    if (wantsPoi) {
      const poiDiff = (b.poiSemanticScore ?? 0) - (a.poiSemanticScore ?? 0);
      if (poiDiff !== 0) return poiDiff;
    }

    return b.matchScore - a.matchScore;
  });

  const paged = scored.slice(skip, skip + limit);
  return {
    intent,
    mode: resolvedMode,
    results: paged,
    domain: promptAnalysis.domain,
    blocked: promptAnalysis.blocked,
    needsClarification: promptAnalysis.needsClarification || needsClarificationFromParser,
    language: promptAnalysis.language,
    normalizedQuery: promptAnalysis.normalized,
    debugQuery: { ...semanticDebugQuery, parser: parserDebug },
  };
}
