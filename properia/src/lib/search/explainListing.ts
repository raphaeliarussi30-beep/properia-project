import type { SearchIntent } from "@/services/search/types";

type ListingSignals = {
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
};

type ListingPoiSummary = {
  v: number;
  mt: number;
  sc: number;
  sp: number;
  pk1: number;
  rs1: number;
};

type ExplainListingInput = {
  intent: SearchIntent;
  listing: {
    id: string;
    title?: string | null;
    location?: string | null;
    address?: string | null;
    price?: number | string | null;
    rooms?: number | null;
    baths?: number | null;
    area?: number | null;
    features?: string[] | null;
    tags?: string[] | null;
    offerType?: string | null;
    propertyType?: string | null;
    details?: string | null;
  };
  signals?: ListingSignals | null;
  poi?: ListingPoiSummary | null;
  poiMatches?: string[];
  scores?: {
    ftsRank?: number;
    semanticScore?: number;
    boostScore?: number;
  };
};

type ExplainListingOutput = {
  chips: string[];
  reasons: string[];
  debug?: {
    ftsRank?: number;
    semanticScore?: number;
    boostScore?: number;
    chipsMeta?: Array<{ label: string; type: "hard" | "preference" | "signal" | "semantic" }>;
  };
};

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const titleCase = (value: string) =>
  value
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const truncateLabel = (value: string, max = 26) => {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1))}\u2026`;
};

const parseNumber = (value?: string | number | null) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const raw = value.trim();
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d.,-]/g, "");
  const hasDot = cleaned.includes(".");
  const hasComma = cleaned.includes(",");
  let normalized = cleaned;
  if (hasDot && hasComma) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (hasDot && !hasComma) {
    normalized = cleaned.replace(/\./g, "");
  } else if (hasComma && !hasDot) {
    normalized = cleaned.replace(/,/g, ".");
  }
  const num = Number(normalized);
  return Number.isNaN(num) ? null : num;
};

const parseDetails = (details?: string | null) => {
  if (!details) return { rooms: null, baths: null, area: null };
  const roomMatch = details.match(/(\d+)\s*quartos?/i);
  const bathMatch = details.match(/(\d+)\s*wc/i);
  const areaMatch = details.match(/(\d+)\s*m2/i);
  return {
    rooms: roomMatch ? Number(roomMatch[1]) : null,
    baths: bathMatch ? Number(bathMatch[1]) : null,
    area: areaMatch ? Number(areaMatch[1]) : null,
  };
};

const formatPriceChip = (value: number, prefix: "≤" | "≥") => {
  const formatted = new Intl.NumberFormat("pt-PT").format(value);
  const short = value >= 1000 ? `${formatted}` : String(value);
  return `${prefix} ${short}`;
};

const pushUnique = (list: string[], value: string) => {
  if (!value) return;
  if (list.includes(value)) return;
  list.push(value);
};

const hasSoftPreferences = (intent: SearchIntent) =>
  intent.softPreferences.length > 0 || Boolean(intent.semanticQuery?.trim());

// ---------- ✅ categorias + aliases (mesmas ideias do ranking) ----------
type PoiCategory =
  | "playground"
  | "pharmacy"
  | "health"
  | "school"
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

const CATEGORY_LABEL: Record<PoiCategory, string> = {
  playground: "Playground perto",
  pharmacy: "Farmácia perto",
  health: "Saúde perto",
  school: "Perto de escolas",
  shopping: "Shopping perto",
  retail: "Comércio perto",
  entertainment: "Lazer perto",
  park: "Perto de parques",
  metro: "Perto do metro",
  gym: "Academia perto",
  supermarket: "Supermercado perto",
  restaurant: "Muitos restaurantes",
  bar: "Bares perto",
  nightlife: "Vida noturna perto",
};

const CATEGORY_ALIASES: Record<PoiCategory, string[]> = {
  playground: ["playground", "parquinho", "parque infantil", "kids", "criancas", "crianças"],
  pharmacy: ["farmacia", "farmácia", "drogaria", "pharmacy"],
  health: ["hospital", "clinica", "clínica", "saude", "saúde", "health", "posto de saude", "posto de saúde", "centro de saude", "centro de saúde"],
  school: ["escola", "escolas", "colegio", "colégio", "creche", "universidade", "faculdade", "school"],
  shopping: ["shopping", "shopping center", "centro comercial", "mall"],
  retail: ["loja", "lojas", "retail", "comercio", "comércio", "rua comercial"],
  entertainment: ["cinema", "teatro", "entretenimento", "lazer", "entertainment"],
  park: ["parque", "parques", "jardim", "verde", "natureza", "park"],
  metro: ["metro", "metrô", "estacao", "estação", "comboio", "trem", "subway", "train"],
  gym: ["academia", "academias", "ginasio", "ginásio", "gym", "fitness", "crossfit", "musculacao", "musculação"],
  supermarket: ["supermercado", "mercado", "mercearia", "hipermercado", "grocery", "supermarket"],
  restaurant: ["restaurante", "restaurantes", "cafe", "café", "restaurant"],
  bar: ["bar", "bares", "pub", "pubs", "cervejaria", "taverna", "barzinho"],
  nightlife: ["vida noturna", "balada", "discoteca", "nightclub", "boate", "club", "clube", "noite"],
};

const detectRequestedCategories = (intentText: string): PoiCategory[] => {
  const t = normalizeText(intentText);
  const cats: PoiCategory[] = [];
  (Object.keys(CATEGORY_ALIASES) as PoiCategory[]).forEach((cat) => {
    if (CATEGORY_ALIASES[cat].some((a) => t.includes(normalizeText(a)))) cats.push(cat);
  });
  // Preferências implícitas por perfil (família, casal, solteiro)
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
      if (!cats.includes(item)) cats.push(item);
    });
  };

  if (hasAny(familyAliases)) {
    pushCats(["school", "park", "supermarket", "health", "pharmacy"]);
  }
  if (hasAny(coupleAliases)) {
    pushCats(["restaurant", "shopping", "entertainment"]);
  }
  if (hasAny(singleAliases)) {
    pushCats(["restaurant", "entertainment"]);
  }
  return cats;
};

// heurística: quando o prompt pediu uma categoria e temos algum poiMatches,
// assumimos que os POIs que vieram são “relacionados” (porque o ranking já filtrou/boostou por categoria)
const shouldAddCategoryChip = (cat: PoiCategory, requested: boolean, poiMatches?: string[]) =>
  requested && Boolean(poiMatches?.length);

export function explainListing({
  intent,
  listing,
  signals,
  poi,
  poiMatches,
  scores,
}: ExplainListingInput): ExplainListingOutput {
  const chips: string[] = [];
  const reasons: string[] = [];

  const listingLocation = `${listing.location ?? ""} ${listing.address ?? ""}`.trim();
  const listingFeatures = [...(listing.features ?? []), ...(listing.tags ?? [])].map((item) =>
    normalizeText(item)
  );

  const parsedDetails = parseDetails(listing.details ?? "");
  const roomsValue = listing.rooms ?? parsedDetails.rooms;
  const bathsValue = listing.baths ?? parsedDetails.baths;
  const areaValue = listing.area ?? parsedDetails.area;
  const priceValue = parseNumber(listing.price ?? null);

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

  const wants = (aliases: string[]) =>
    aliases.some((alias) => intentText.includes(normalizeText(alias)));

  const requestedCategories = detectRequestedCategories(intentText);

  const hardChips: Array<{ label: string; type: "hard" }> = [];
  const familyChips: Array<{ label: string; type: "preference" }> = [];
  const signalChips: Array<{ label: string; type: "signal" }> = [];
  const semanticChips: Array<{ label: string; type: "semantic" }> = [];

  // ✅ Corrigido: type explícito (antes podia virar "hard" errado)
  const pushTyped = <T extends "hard" | "preference" | "signal" | "semantic">(
    list: Array<{ label: string; type: T }>,
    type: T,
    label: string
  ) => {
    if (!label) return;
    const already = list.some((item) => item.label === label);
    if (already) return;
    list.push({ label, type });
  };

  // --- hard chips ---
  if (intent.hardFilters.location?.text) {
    const needle = normalizeText(intent.hardFilters.location.text);
    if (needle && normalizeText(listingLocation).includes(needle)) {
      pushTyped(hardChips, "hard", titleCase(intent.hardFilters.location.text));
      reasons.push(`Localização compatível: ${intent.hardFilters.location.text}`);
    }
  }

  if (intent.hardFilters.rooms?.exact !== undefined && roomsValue !== null) {
    pushTyped(hardChips, "hard", `T${roomsValue}`);
    reasons.push(`Tipologia bate com T${roomsValue}`);
  }

  if (intent.hardFilters.baths?.exact !== undefined && bathsValue !== null) {
    pushTyped(hardChips, "hard", `${bathsValue} WC`);
    reasons.push(`Número de WC compatível: ${bathsValue}`);
  }

  if (intent.hardFilters.price?.max !== undefined && priceValue !== null) {
    if (priceValue <= intent.hardFilters.price.max) {
      pushTyped(hardChips, "hard", formatPriceChip(intent.hardFilters.price.max, "≤"));
      reasons.push(`Preço dentro do limite: €${intent.hardFilters.price.max}`);
    }
  }

  if (intent.hardFilters.area?.min !== undefined && areaValue !== null) {
    if (areaValue >= intent.hardFilters.area.min) {
      pushTyped(hardChips, "hard", `≥ ${intent.hardFilters.area.min} m²`);
      reasons.push(`Área atende ao mínimo: ${intent.hardFilters.area.min} m²`);
    }
  }

  if (intent.hardFilters.offerType?.value && listing.offerType) {
    if (normalizeText(listing.offerType) === normalizeText(intent.hardFilters.offerType.value)) {
      pushTyped(hardChips, "hard", titleCase(listing.offerType));
      reasons.push(`Tipo de oferta compatível: ${listing.offerType}`);
    }
  }

  if (intent.hardFilters.propertyType?.value && listing.propertyType) {
    if (normalizeText(listing.propertyType) === normalizeText(intent.hardFilters.propertyType.value)) {
      pushTyped(hardChips, "hard", titleCase(listing.propertyType));
      reasons.push(`Tipo de imóvel compatível: ${listing.propertyType}`);
    }
  }

  if (intent.hardFilters.features?.values?.length) {
    intent.hardFilters.features.values.forEach((feature) => {
      const normalized = normalizeText(feature);
      if (listingFeatures.includes(normalized)) {
        pushTyped(hardChips, "hard", titleCase(feature));
        reasons.push(`Inclui ${feature}`);
      }
    });
  }

  // --- poiSummary chips (mantém seu comportamento atual) ---
  if (poi) {
    if (
      poi.sc < 900 &&
      wants(["escola", "escolas", "colégio", "colegio", "creche", "universidade", "perto da escola", "perto das escolas"])
    ) {
      pushTyped(familyChips, "preference", "Perto de escolas");
      reasons.push("Perto de escolas");
    }

    if (
      poi.sp < 600 &&
      wants(["supermercado", "mercado", "mercearia", "grocery", "perto do supermercado", "perto do mercado"])
    ) {
      pushTyped(familyChips, "preference", "Supermercado perto");
      reasons.push("Supermercado próximo");
    }

    if (
      poi.pk1 >= 2 &&
      wants(["parque", "parques", "jardim", "verde", "natureza", "campo", "perto do parque", "perto do jardim"])
    ) {
      pushTyped(familyChips, "preference", "Perto de parques");
      reasons.push("Vários parques nas proximidades");
    }

    if (
      poi.rs1 >= 15 &&
      wants(["restaurante", "restaurantes", "cafe", "café", "bar", "noite", "vida noturna", "perto de restaurantes", "perto de cafes"])
    ) {
      pushTyped(familyChips, "preference", "Muitos restaurantes");
      reasons.push("Restaurantes e cafés por perto");
    }

    if (
      poi.br1 >= 2 &&
      wants(["bar", "bares", "pub", "pubs", "cervejaria", "taverna", "barzinho", "perto de bares"])
    ) {
      pushTyped(familyChips, "preference", "Bares perto");
      reasons.push("Bares por perto");
    }

    if (
      poi.nt1 >= 1 &&
      wants(["vida noturna", "balada", "discoteca", "nightclub", "boate", "clube", "noite"])
    ) {
      pushTyped(familyChips, "preference", "Vida noturna perto");
      reasons.push("Vida noturna por perto");
    }

    if (
      poi.mt < 700 &&
      wants([
        "metro",
        "metrô",
        "perto do metro",
        "perto do metrô",
        "perto da estacao",
        "perto da estação",
        "estacao de metro",
        "estação de metro",
        "estacao de metrô",
        "estação de metrô",
        "comboio",
        "trem",
        "subway",
        "train",
      ])
    ) {
      pushTyped(familyChips, "preference", "Perto do metro");
      reasons.push("Estação de metro próxima");
    }
  }

  // --- ✅ category chips (para TODAS as categorias) ---
  // Regra: se o prompt pediu e veio poiMatches do backend, adiciona chip da categoria
  const safePoiMatches = (poiMatches ?? []).filter(Boolean);

  (Object.keys(CATEGORY_LABEL) as PoiCategory[]).forEach((cat) => {
    const requested = requestedCategories.includes(cat);
    if (shouldAddCategoryChip(cat, requested, safePoiMatches)) {
      pushTyped(familyChips, "preference", CATEGORY_LABEL[cat]);
      reasons.push(`${CATEGORY_LABEL[cat]} (por POIs próximos)`);
    }
  });

  // --- POIs encontrados (chips com nomes) ---
  if (safePoiMatches.length) {
    safePoiMatches
      .slice(0, 3)
      .forEach((name) => {
        const label = truncateLabel(`Perto de ${name}`, 28);
        pushTyped(familyChips, "preference", label);
        reasons.push(`POI encontrado: ${name}`);
      });
  }

  // --- signals ---
  const confidence = signals?.c ?? 0;
  const allowSignal = (score: number, strong = 0.85) =>
    confidence >= 0.5 ? score >= strong : score >= 0.85;

  if (signals) {
    if (allowSignal(signals.b, 0.7) && wants(["iluminado", "bem iluminado", "luz natural", "ensolarado", "muita luz"])) {
      pushTyped(signalChips, "signal", "Bem iluminado");
      reasons.push("Boa iluminação natural (fotos)");
    }
    if (allowSignal(signals.m, 0.65) && wants(["moderno", "moderna", "contemporaneo", "contemporâneo"])) {
      pushTyped(signalChips, "signal", "Moderno");
      reasons.push("Acabamentos modernos (fotos)");
    }
    if (allowSignal(signals.os, 0.6) && wants(["open space", "cozinha aberta", "cozinha americana", "planta aberta"])) {
      pushTyped(signalChips, "signal", "Open space");
      reasons.push("Ambiente aberto (fotos)");
    }
    if (allowSignal(signals.ba, 0.6) && wants(["varanda", "terraço", "terraco", "sacada"])) {
      pushTyped(signalChips, "signal", "Varanda");
      reasons.push("Varanda identificada nas fotos");
    }
    if (allowSignal(signals.r, 0.75) && wants(["renovado", "remodelado", "reformado", "novo"])) {
      pushTyped(signalChips, "signal", "Renovado");
      reasons.push("Indícios de renovação (fotos)");
    }
    if (allowSignal(signals.nr, 0.7) && wants(["precisa de obras", "obra", "obras", "reforma", "reformar", "remodelar"])) {
      pushTyped(signalChips, "signal", "Precisa de obras");
      reasons.push("Indícios de necessidade de obras (fotos)");
    }
    if (signals.iq < 0.4 && wants(["foto", "fotos", "imagem", "imagens", "video", "vídeo"])) {
      reasons.push("Fotos pouco claras");
    }
  }

  // --- semantic chips ---
  const semanticScore = scores?.semanticScore;
  const ftsRank = scores?.ftsRank;

  if (hasSoftPreferences(intent) && typeof semanticScore === "number" && semanticScore >= 70) {
    //pushTyped(semanticChips, "semantic", "Combina com sua busca");
    if (intent.semanticQuery?.trim()) {
      reasons.push(`Texto do anúncio é muito parecido com: ${intent.semanticQuery}`);
    } else {
      reasons.push("Termos do anúncio batem com sua busca");
    }
  } else if (hasSoftPreferences(intent) && typeof ftsRank === "number" && ftsRank >= 0.2) {
    pushTyped(semanticChips, "semantic", "Alta relevância");
    reasons.push("Termos do anúncio batem com sua busca");
  }

  const ordered = [
    ...hardChips.slice(0, 2),
    ...familyChips,
    ...hardChips.slice(2),
    ...signalChips,
    ...semanticChips,
  ];

  ordered.forEach((chip) => pushUnique(chips, chip.label));

  return {
    chips: chips.slice(0, 6),
    reasons: reasons.filter(Boolean).slice(0, 10),
    debug: {
      ...(scores ?? {}),
      chipsMeta: ordered,
    },
  };
}
