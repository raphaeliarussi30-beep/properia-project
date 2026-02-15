"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Eye,
  Heart,
  BedDouble,
  Bath,
  Ruler,
  Search,
  Sparkles,
  CheckCircle2,
  Menu,
  MapPin,
  Map as MapIcon,
  List,
  Car,
  Mic,
  ShoppingBag,
  GraduationCap,
  TreePine,
  Hospital,
  Utensils,
  Dumbbell,
  Store,
  Train,
  Pill,
  Baby,
  Footprints,
  Bus,
  Moon,
  GlassWater,
  Leaf,
  Home,
  BookOpen,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { ListingThumbCarousel } from "@/components/listings/ListingThumbCarousel";
import { LimboFeedbackChips } from "@/components/search/LimboFeedbackChips";
import { Logo } from "@/components/branding/Logo";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { UserStatus } from "@/components/auth/UserStatus";
import type { ListingView } from "@/types/listings";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { portugalCities } from "@/data/portugalCities";
import type { SearchIntent } from "@/services/search/types";
import {
  buildCardAiDetails,
  buildCardAiSummary,
  type CardAiListingContext,
  type CardAiParsedInput,
} from "@/lib/search/cardAiSummary";
import { buildCardRuleDebugRows, type CardRuleDebugRow } from "@/components/listings/ruleDebug";

const LazyMap = dynamic(
  () => import("@/components/map/MapboxMap").then((mod) => mod.MapboxMap),
  { ssr: false }
);

type Filters = {
  districts: string[];
  rooms: string[];
  keywords: string[];
  offerType?: "Venda" | "Arrendamento";
  propertyType?: string;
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
  status?: string;
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

type FacetCount = {
  value: string;
  count: number;
};

type FacetNumberCount = {
  value: number;
  count: number;
};

type ListingFacets = {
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

type ParsedFilters = {
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  rooms?: number;
  baths?: number;
  minArea?: number;
  maxArea?: number;
  keywords?: string[];
  propertyTypes?: string[];
  intent?: "arrendar" | "comprar";
  offerType?: "Venda" | "Arrendamento";
  ambience?: "quiet" | "nightlife";
  setting?: "nature" | "central";
};

const districts = portugalCities;
const roomOptions = ["T0", "T1", "T2", "T3", "T4+"];
const keywordOptions = Array.from(new Set([
  "T0 / Studio",
  "T1",
  "T2",
  "T3",
  "T4",
  "T5+",
  "Duplex",
  "Triplex",
  "Penthouse",
  "Loft",
  "Moradia isolada",
  "Moradia geminada",
  "Moradia em banda",
  "Andar de moradia",
  "Varanda",
  "Terraço",
  "Jardim",
  "Logradouro",
  "Piscina",
  "Piscina privada",
  "Piscina comum",
  "Churrasqueira",
  "Zona de lazer",
  "Vista desafogada",
  "Vista panorâmica",
  "Vista mar",
  "Vista rio",
  "Vista cidade",
  "Vista serra",
  "Vista jardim",
  "Ar condicionado",
  "Aquecimento central",
  "Aquecimento elétrico",
  "Aquecimento a gás",
  "Recuperador de calor",
  "Lareira",
  "Piso radiante",
  "Ventilação natural",
  "Janelas duplas",
  "Caixilharia térmica",
  "Isolamento térmico",
  "Isolamento acústico",
  "Cozinha equipada",
  "Cozinha parcialmente equipada",
  "Cozinha independente",
  "Cozinha open space",
  "Placa",
  "Forno",
  "Exaustor",
  "Micro-ondas",
  "Máquina de lavar loiça",
  "Máquina de lavar roupa",
  "Frigorífico",
  "Despensa",
  "Mobilado",
  "Semi-mobilado",
  "Não mobilado",
  "Roupeiros embutidos",
  "Closet",
  "Garagem",
  "Garagem box",
  "Lugar de garagem",
  "Estacionamento exterior",
  "Estacionamento coberto",
  "Arrumos",
  "Arrecadação",
  "Cave",
  "Anexo",
  "Prédio com elevador",
  "Prédio sem elevador",
  "Condomínio fechado",
  "Portaria",
  "Videovigilância",
  "Segurança 24h",
  "Jardim comum",
  "Piscina comum",
  "Sala de condomínio",
  "Ginásio",
  "Parque infantil",
  "Acessos controlados",
  "Novo",
  "Em construção",
  "Como novo",
  "Bom estado",
  "Renovado",
  "Totalmente remodelado",
  "A necessitar obras",
  "Projeto aprovado",
  "Pronto a habitar",
  "Perto do metro",
  "Perto do comboio",
  "Perto de paragens de autocarro",
  "Bons acessos",
  "Acesso rápido à autoestrada",
  "Perto de escolas",
  "Perto de universidades",
  "Perto de hospitais",
  "Perto de supermercados",
  "Perto de comércio",
  "Perto de serviços",
  "Zona tranquila",
  "Zona central",
  "Zona residencial",
  "Centro histórico",
  "Certificado energético A+",
  "Certificado energético A",
  "Certificado energético B",
  "Certificado energético C",
  "Painéis solares",
  "Energia solar térmica",
  "Bomba de calor",
  "Pré-instalação de painéis solares",
  "Eficiência energética elevada",
  "Acesso para mobilidade reduzida",
  "Casa de banho adaptada",
  "Elevador adaptado",
  "Rampas de acesso",
  "Aceita animais",
  "Não aceita animais",
  "Aceita fumadores",
  "Não aceita fumadores",
  "Despesas incluídas",
  "Despesas não incluídas",
  "Contrato mínimo",
  "Disponível imediatamente",
  "Arrendamento de longa duração",
  "Arrendamento temporário",
  "Ideal para estudantes",
  "Porta blindada",
  "Alarme",
  "Vídeo porteiro",
  "Estores elétricos",
  "Vidros duplos de segurança",
  "Sistema contra incêndios",
  "Boa exposição solar",
  "Exposição solar nascente/poente",
  "Pé-direito alto",
  "Tetos falsos",
  "Iluminação embutida",
  "Domótica",
  "Fibra ótica",
  "Internet incluída",
  "TV por cabo",
]));

const PRICE_MIN = 0;
const PRICE_MAX = 1_000_000;

const cityMapConfig: Record<
  string,
  { center: [number, number]; zoom: number }
> = {
  lisboa: { center: [-9.142685, 38.736946], zoom: 11 },
  porto: { center: [-8.629105, 41.157944], zoom: 12 },
};
const portugalMapConfig = { center: [-8.3, 39.6] as [number, number], zoom: 6 };

const formatCurrencyInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `€ ${grouped}`;
};

function parseNumberWithSuffix(input: string) {
  const cleaned = input.toLowerCase().trim();
  const hasMillion = /m/.test(cleaned);
  const hasThousand = /k/.test(cleaned);
  const numeric = hasMillion || hasThousand
    ? Number(cleaned.replace(",", ".").replace(/[^\d.]/g, ""))
    : Number(cleaned.replace(/[^\d]/g, ""));
  if (Number.isNaN(numeric)) return null;
  if (hasMillion) return Math.round(numeric * 1_000_000);
  if (hasThousand) return Math.round(numeric * 1_000);
  return Math.round(numeric);
}

function extractPrices(text: string) {
  const matches = text.match(/(\d+[.,]?\d*)\s*(k|m)?/gi) ?? [];
  const values = matches
    .map((match) => parseNumberWithSuffix(match))
    .filter((value): value is number => value !== null);
  return values;
}

function parseRoomsCount(details: string) {
  const match = details.match(/(\d+)\s?quartos?/i);
  return match ? Number(match[1]) : null;
}

function parseBathsCount(details: string) {
  const match = details.match(/(\d+)\s?wc/i);
  return match ? Number(match[1]) : null;
}

function parseArea(details: string) {
  const match = details.match(/(\d+)\s?m2/i);
  return match ? Number(match[1]) : null;
}

function buildSummary(filters: Filters) {
  const parts: string[] = [];
  if (filters.offerType) {
    parts.push(filters.offerType);
  }
  if (filters.districts.length) {
    parts.push(filters.districts.join(", "));
  }
  if (filters.rooms.length) {
    parts.push(filters.rooms.join(", "));
  }
  if (filters.maxPrice) {
    parts.push(`até ${filters.maxPrice / 1000}k`);
  }
  if (filters.minPrice) {
    parts.push(`mais de ${filters.minPrice / 1000}k`);
  }
  if (filters.keywords.length) {
    parts.push(filters.keywords.join(", "));
  }
  if (!parts.length) {
    return "";
  }
  return parts.join(" - ");
}

const buildSummaryWithParsed = (
  filters: Filters,
  parsed: ParsedFilters | null,
  removedCity?: string,
  removedRoom?: string,
  excludedKeywords: string[] = [],
  excludedPropertyTypes: string[] = [],
  excludeMinPrice = false,
  excludeMaxPrice = false
) => {
  const removedRoomNumber =
    removedRoom && /\d+/.test(removedRoom)
      ? Number(removedRoom.match(/\d+/)?.[0])
      : null;
  const excludedKeywordSet = new Set(
    excludedKeywords.map((item) => item.toLowerCase())
  );
  const excludedPropertyTypeSet = new Set(
    excludedPropertyTypes.map((item) => item.toLowerCase())
  );
  const merged: Filters = {
    ...filters,
    districts: filters.districts.length
      ? filters.districts
      : parsed?.city &&
          (!removedCity ||
            parsed.city.toLowerCase() !== removedCity.toLowerCase())
        ? [parsed.city]
        : [],
    rooms:
      filters.rooms.length > 0
        ? filters.rooms
        : parsed?.rooms !== undefined &&
            (!removedRoomNumber || parsed.rooms !== removedRoomNumber)
          ? [`T${parsed.rooms}`]
          : [],
    keywords:
      filters.keywords.length > 0
        ? filters.keywords
        : parsed?.keywords?.length
          ? parsed.keywords.filter(
              (item) => !excludedKeywordSet.has(item.toLowerCase())
            )
          : [],
    minPrice:
      filters.minPrice !== undefined
        ? filters.minPrice
        : excludeMinPrice
          ? undefined
          : parsed?.minPrice ?? undefined,
    maxPrice:
      filters.maxPrice !== undefined
        ? filters.maxPrice
        : excludeMaxPrice
          ? undefined
          : parsed?.maxPrice ?? undefined,
    offerType:
      filters.offerType ??
      (parsed?.offerType
        ? parsed.offerType
        : parsed?.intent
          ? parsed.intent === "comprar"
            ? "Venda"
            : "Arrendamento"
          : undefined),
  };
  const parsedPropertyTypes = (parsed?.propertyTypes ?? []).filter(
    (item) => !excludedPropertyTypeSet.has(item.toLowerCase())
  );
  if (!merged.keywords.length && parsedPropertyTypes.length) {
    merged.keywords = parsedPropertyTypes;
  }
  return buildSummary(merged);
};

const stripTermFromQuery = (query: string, term: string) => {
  if (!term) return query;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return query
    .replace(new RegExp(`\\b${escaped}\\b`, "gi"), "")
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*,/g, ",")
    .replace(/\s+,/g, ",")
    .replace(/,\s+/g, ", ")
    .trim();
};

const cleanupQuery = (query: string) =>
  query
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*,/g, ",")
    .replace(/\s+,/g, ",")
    .replace(/,\s+/g, ", ")
    .trim();

const buildNumberPattern = (value: number) => {
  const digits = String(Math.round(value)).replace(/\D/g, "");
  if (digits.length <= 3) return digits;
  const groups: string[] = [];
  for (let i = digits.length; i > 0; i -= 3) {
    groups.unshift(digits.slice(Math.max(0, i - 3), i));
  }
  const grouped = groups.join("[\\s.,]?");
  return `(?:${digits}|${grouped})`;
};

const stripPriceTerm = (query: string, value: number, mode: "min" | "max") => {
  const numberPattern = buildNumberPattern(value);
  const keyword =
    mode === "max"
      ? "(?:até|ate|max|máximo|maximo|no maximo|no máximo)"
      : "(?:desde|min|mínimo|minimo|a partir de)";
  return cleanupQuery(
    query
      .replace(
        new RegExp(`${keyword}?\\s*€?\\s*${numberPattern}(?:\\s?euros?)?`, "gi"),
        ""
      )
      .replace(/€/g, "")
  );
};

const stripAreaTerm = (query: string, value: number) => {
  const numberPattern = buildNumberPattern(value);
  return cleanupQuery(
    query.replace(
      new RegExp(`(?:≥\\s*)?${numberPattern}\\s*(?:m2|m²|metros?)`, "gi"),
      ""
    )
  );
};

const PAGE_SIZE = 12;
const normalizeSort = (value?: string | null) => {
  if (!value) return "relevance" as const;
  const allowed = new Set(["relevance", "price_asc", "price_desc", "newest"]);
  return (allowed.has(value) ? value : "relevance") as
    | "relevance"
    | "price_asc"
    | "price_desc"
    | "newest";
};
const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const extractTerms = (input: string) => {
  const normalized = normalizeText(input);
  return normalized
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length >= 2);
};

const stripIntentTerms = (value: string) =>
  value
    .replace(/\b(arrendament\w*|alug\w*|rend\w*|venda|comprar|compra)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

const stripPriceTerms = (value: string) => {
  let next = value;
  next = next.replace(
    /(até|ate|max|máximo|maximo|no maximo|no máximo|desde|min|mínimo|minimo|a partir de)?\s*€?\s*[\d.,]+(?:\s?[km])?(?:\s?euros?)?/gi,
    ""
  );
  next = next.replace(/€/g, "");
  next = next.replace(/\b(euros?)\b/gi, "");
  next = next.replace(/\b(ate|até|max|máximo|maximo|no maximo|no máximo|desde|min|mínimo|minimo|a partir de)\b/gi, "");
  return next.replace(/\s{2,}/g, " ").replace(/,\s*,/g, ",").trim();
};

const formatPriceSuggestion = (value: number) =>
  new Intl.NumberFormat("pt-PT").format(value);

const formatListingPrice = (value: string | number | null | undefined) => {
  if (value === null || value === undefined) return "-";
  if (typeof value === "number") {
    return new Intl.NumberFormat("pt-PT").format(value);
  }
  const raw = value.trim();
  if (!raw) return "-";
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
  if (Number.isNaN(num)) return value;
  return new Intl.NumberFormat("pt-PT").format(num);
};

export function ListingsChatView({
  listings,
  total,
  initialQuery,
  initialSort,
  initialSearchType,
  parserDebug,
}: {
  listings: ListingView[];
  total: number;
  initialQuery?: string;
  initialSort?: "relevance" | "price_asc" | "price_desc" | "newest";
  initialSearchType?: "traditional" | "prompt";
  parserDebug?: unknown | null;
}) {
  const [filters, setFilters] = useState<Filters>({
    districts: [],
    rooms: [],
    keywords: [],
  });
  const [preferenceKeywords, setPreferenceKeywords] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Descreva o imóvel ideal. Posso filtrar por zona, tipologia e preço.",
    },
  ]);
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const urlQuery = searchParams.get("q")?.trim() ?? "";
  const urlSort = searchParams.get("sort")?.trim() ?? "";
  const urlSearchType = searchParams.get("search")?.trim() ?? "";
  const urlOverridesRaw = searchParams.get("overrides")?.trim() ?? "";
  const urlCity = searchParams.get("city")?.trim() ?? "";
  const urlRooms = searchParams.get("rooms")?.trim() ?? "";
  const urlMinPrice = searchParams.get("minPrice")?.trim() ?? "";
  const urlMaxPrice = searchParams.get("maxPrice")?.trim() ?? "";
  const urlBaths = searchParams.get("baths")?.trim() ?? "";
  const urlMinArea = searchParams.get("minArea")?.trim() ?? "";
  const urlMaxArea = searchParams.get("maxArea")?.trim() ?? "";
  const urlFloor = searchParams.get("floor")?.trim() ?? "";
  const urlYearBuilt = searchParams.get("yearBuilt")?.trim() ?? "";
  const urlEnergy = searchParams.get("energy")?.trim() ?? "";
  const urlCondoFeeMin = searchParams.get("condoFeeMin")?.trim() ?? "";
  const urlCondoFeeMax = searchParams.get("condoFeeMax")?.trim() ?? "";
  const urlImiMin = searchParams.get("imiMin")?.trim() ?? "";
  const urlImiMax = searchParams.get("imiMax")?.trim() ?? "";
  const urlFeatures = searchParams.get("features")?.trim() ?? "";
  const urlStatus = searchParams.get("status")?.trim() ?? "";
  const urlFeatured = searchParams.get("featured")?.trim() ?? "";
  const urlPropertyType = searchParams.get("propertyType")?.trim() ?? "";
  const urlKeywords = searchParams.get("keywords")?.trim() ?? "";
  const urlOfferType = searchParams.get("offerType")?.trim() ?? "";
  const urlOverrides = useMemo(() => {
    if (!urlOverridesRaw) return null;
    try {
      return JSON.parse(urlOverridesRaw);
    } catch {
      try {
        return JSON.parse(decodeURIComponent(urlOverridesRaw));
      } catch {
        return null;
      }
    }
  }, [urlOverridesRaw]);
  const urlOverrideQuery =
    urlOverrides && typeof urlOverrides.q === "string" ? urlOverrides.q : null;
  const initialSemanticSearch = initialSearchType !== "traditional";
  const [lastQuery, setLastQuery] = useState<string | null>(
    (urlQuery || initialQuery?.trim()) ?? null
  );
  const [queryOverride, setQueryOverride] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(
    (urlQuery || initialQuery?.trim() || "").trim()
  );
  const [typingText, setTypingText] = useState("");
  const [typingActive, setTypingActive] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [editingChipId, setEditingChipId] = useState<string | null>(null);
  const [chipDraft, setChipDraft] = useState("");
  const [sortBy, setSortBy] = useState<
    "relevance" | "price_asc" | "price_desc" | "newest"
  >(normalizeSort(initialSort ?? urlSort));
  const { t } = useLanguage();
  const initialQueryApplied = useRef(false);
  const urlSyncRef = useRef(false);
  const hasRedirectedRef = useRef(false);
  const filtersInitializedRef = useRef(false);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const [results, setResults] = useState<ListingView[]>(listings);
  const [searchSummary, setSearchSummary] = useState<{
    title: string | null;
    subtitle: string | null;
    notAvailable?: string[];
    notMatched?: string[];
    ignoredTerms?: string[];
    overall?: {
      matchedAny: string[];
      missingAll: string[];
      notAvailable: string[];
      notMatched: string[];
    };
  } | null>(null);
  const [promptIntent, setPromptIntent] = useState<
    | {
        intentions: Array<{ key: string; label: string }>;
      }
    | null
  >(null);
  const renderSummaryChips = (
    items: string[],
    style: "neutral" | "warn" | "info" = "neutral"
  ) => {
    if (!items.length) return null;
    const base =
      style === "warn"
        ? "border-amber-200 bg-amber-50 text-amber-700"
        : style === "info"
          ? "border-sky-200 bg-sky-50 text-sky-700"
          : "border-zinc-200 bg-zinc-50 text-zinc-600";
    return (
      <div className="flex max-w-full flex-wrap items-center gap-2 overflow-x-auto pb-1">
        {items.map((term) => (
          <span
            key={term}
            className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${base}`}
          >
            {term}
          </span>
        ))}
      </div>
    );
  };
  const [searchIntent, setSearchIntent] = useState<SearchIntent | null>(null);
  const [intentForCard, setIntentForCard] = useState<{
    intentVersion?: "v1";
    lifestyleIntents?: Record<string, number>;
    propertyIntents?: Record<string, number>;
    must?: Array<{
      type?: string;
      featureKey?: string;
      operator?: string;
      value?: number;
      weight?: number;
    }>;
    should?: Array<{
      type?: string;
      featureKey?: string;
      operator?: string;
      value?: number;
      weight?: number;
    }>;
    avoid?: Array<{
      type?: string;
      featureKey?: string;
      operator?: string;
      value?: number;
      weight?: number;
    }>;
    requiredPropertyFeatures?: string[];
    preferredPropertyFeatures?: string[];
    avoidedPropertyFeatures?: string[];
  } | null>(null);
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(total > listings.length);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [mobileTab, setMobileTab] = useState<"list" | "map">("list");
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [favoritePulseId, setFavoritePulseId] = useState<string | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showSortSheet, setShowSortSheet] = useState(false);
  const [poiModalListing, setPoiModalListing] = useState<ListingView | null>(null);
  const [poiModalCategory, setPoiModalCategory] = useState<string | null>(null);
  const [aiExplainModal, setAiExplainModal] = useState<{
    listingId: string;
    listingTitle: string;
    summary: ReturnType<typeof buildCardAiSummary>;
    details: ReturnType<typeof buildCardAiDetails>;
    debugRules: CardRuleDebugRow[];
  } | null>(null);
  const [needsFeedback, setNeedsFeedback] = useState(false);
  const [intentOptions, setIntentOptions] = useState<string[]>([]);
  const [suggestedIntents, setSuggestedIntents] = useState<string[]>([]);
  const [showFeedbackPrompt, setShowFeedbackPrompt] = useState(true);
  const [lastFeedbackQuery, setLastFeedbackQuery] = useState<string | null>(null);
  const [blockedSearch, setBlockedSearch] = useState(false);
  const [blockedSuggestion, setBlockedSuggestion] = useState<string | null>(null);
  const [genericPrompt, setGenericPrompt] = useState(false);
  const [genericPrefs, setGenericPrefs] = useState<string[]>([]);
  const [parsedFilters, setParsedFilters] = useState<ParsedFilters | null>(null);
  const [debugQuery, setDebugQuery] = useState<any>(null);
  const [normalizedQuery, setNormalizedQuery] = useState<string | null>(null);
  const [responseLanguage, setResponseLanguage] = useState<string | null>(null);
  const [responseDomain, setResponseDomain] = useState<string | null>(null);
  const [showParserModal, setShowParserModal] = useState(false);
  const [useSemanticSearch] = useState(initialSemanticSearch);
  const [showMobileHeader, setShowMobileHeader] = useState(false);
  const [traditionalForm, setTraditionalForm] = useState({
    city: "",
    rooms: "",
    offerType: "",
    minPrice: "",
    maxPrice: "",
    keywords: "",
  });
  const [cityAutocompleteOpen, setCityAutocompleteOpen] = useState(false);
  const [showMoreTraditionalFilters, setShowMoreTraditionalFilters] =
    useState(false);
  const [semanticDetected, setSemanticDetected] = useState(false);
  const promptExamples = useMemo(
    () => [
      "T2 no Porto, perto do metro, até € 350.000",
      "Arrendar em Lisboa com varanda e garagem",
      "Moradia com piscina em Braga",
      "Estúdio no centro de Coimbra",
    ],
    []
  );

  const normalizeText = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const categoryToFeatureKeys: Record<
    string,
    { minKey?: string; countKey?: string }
  > = {
    metro: { minKey: "TRANSPORT_METRO_MIN_M" },
    bus: { minKey: "TRANSPORT_STATION_MIN_M" },
    school: { minKey: "EDUCATION_SCHOOL_MIN_M" },
    playground: { minKey: "EDUCATION_CHILDCARE_MIN_M" },
    pharmacy: { minKey: "HEALTH_PHARMACY_MIN_M" },
    health: { minKey: "HEALTH_HOSPITAL_MIN_M" },
    supermarket: { minKey: "SHOP_SUPERMARKET_MIN_M" },
    park: { minKey: "LEISURE_PARK_MIN_M", countKey: "LEISURE_PARK_COUNT_1000M" },
    bar: { minKey: "FOOD_BAR_MIN_M", countKey: "FOOD_BAR_COUNT_1000M" },
    nightlife: { minKey: "FOOD_NIGHTCLUB_MIN_M" },
    restaurant: { countKey: "FOOD_RESTAURANT_COUNT_1000M" },
    highway: { minKey: "ROAD_MOTORWAY_LINK_MIN_M" },
    beach: { minKey: "BEACH_MIN_M" },
    shopping: { minKey: "SHOP_SUPERMARKET_MIN_M" },
  };

  const deriveFeatureKeyFromText = (value: string) => {
    const text = normalizeText(value);
    if (text.includes("metro")) return "TRANSPORT_METRO_MIN_M";
    if (text.includes("estacao") || text.includes("comboio") || text.includes("trem")) {
      return "TRANSPORT_STATION_MIN_M";
    }
    if (text.includes("escola")) return "EDUCATION_SCHOOL_MIN_M";
    if (text.includes("creche")) return "EDUCATION_CHILDCARE_MIN_M";
    if (text.includes("farmacia")) return "HEALTH_PHARMACY_MIN_M";
    if (text.includes("hospital")) return "HEALTH_HOSPITAL_MIN_M";
    if (text.includes("supermercado")) return "SHOP_SUPERMARKET_MIN_M";
    if (text.includes("parque")) return "LEISURE_PARK_COUNT_1000M";
    if (text.includes("bar")) return "FOOD_BAR_MIN_M";
    if (text.includes("discoteca") || text.includes("boate") || text.includes("nightclub")) {
      return "FOOD_NIGHTCLUB_MIN_M";
    }
    if (text.includes("praia") || text.includes("mar")) return "BEACH_MIN_M";
    if (text.includes("autoestrada") || text.includes("acesso rapido")) {
      return "ROAD_MOTORWAY_LINK_MIN_M";
    }
    if (text.includes("estacionamento")) return "AMENITY_PARKING_MIN_M";
    return null;
  };

  const citySuggestions = useMemo(() => {
    const query = normalizeText(traditionalForm.city.trim());
    if (!query) return portugalCities.slice(0, 10);
    return portugalCities
      .filter((city) => normalizeText(city).includes(query))
      .slice(0, 10);
  }, [traditionalForm.city]);
  const [searchMode, setSearchMode] = useState<
    "hard" | "semantic" | "hybrid" | "none"
  >("none");
  const [excludedParsedKeywords, setExcludedParsedKeywords] = useState<string[]>(
    []
  );
  const [excludedParsedPropertyTypes, setExcludedParsedPropertyTypes] = useState<
    string[]
  >([]);
  const [excludeParsedMinPrice, setExcludeParsedMinPrice] = useState(false);
  const [excludeParsedMaxPrice, setExcludeParsedMaxPrice] = useState(false);
  const [suggestionIteration, setSuggestionIteration] = useState(0);

  const parsedOverrides = useMemo(() => {
    if (!urlOverridesRaw) return null;
    try {
      const parsed = JSON.parse(urlOverridesRaw) as { q?: string };
      return typeof parsed.q === "string" ? parsed : null;
    } catch {
      return null;
    }
  }, [urlOverridesRaw]);

  useEffect(() => {
    if (parsedOverrides?.q) {
      setQueryOverride(parsedOverrides.q);
    } else {
      setQueryOverride(null);
    }
  }, [parsedOverrides?.q]);
  const [semanticQuery, setSemanticQuery] = useState("");
  const semanticTerms = useMemo(
    () =>
      semanticQuery
        .split(/[;,]/g)
        .map((term) => term.trim())
        .filter((term) => term.length >= 3),
    [semanticQuery]
  );
  const parserPayload = useMemo<Record<string, unknown>>(
    () => ({
      intent: searchIntent,
      parsedFilters,
      semanticQuery: semanticQuery || null,
      normalizedQuery,
      language: responseLanguage,
      domain: responseDomain,
      mode: searchMode === "none" ? null : searchMode,
      debugQuery,
    }),
    [
      searchIntent,
      parsedFilters,
      semanticQuery,
      normalizedQuery,
      responseLanguage,
      responseDomain,
      searchMode,
      debugQuery,
    ]
  );
  const semanticSyncRef = useRef<string | null>(null);
  const lastRequestRef = useRef<string | null>(null);
  const hasEmptyQueryParam = searchParams.has("q") && !urlQuery;
  const debugMode = false;
  const limboLearningEnabled =
    process.env.NEXT_PUBLIC_ENABLE_LIMBO_LEARNING === "true" || needsFeedback;
  const mobileSummary = useMemo(() => {
    const summary = buildSummary(filters);
    if (summary) return summary;
    if (searchInput.trim()) return searchInput.trim();
    return "";
  }, [filters, searchInput]);
  const sortLabels: Record<typeof sortBy, string> = {
    relevance: t("listings.bestResults"),
    newest: "Mais recentes",
    price_asc: "Menor preço",
    price_desc: "Maior preço",
  };
  const hardFilterChips = useMemo(() => {
    if (!searchIntent) return [];
    const chips: Array<{
      id: string;
      label: string;
      kind:
        | "location"
        | "offerType"
        | "propertyType"
        | "rooms"
        | "baths"
        | "minPrice"
        | "maxPrice"
        | "minArea";
      value: string | number;
    }> = [];
    const { hardFilters } = searchIntent;
    if (hardFilters.location?.text) {
      chips.push({
        id: `hard-location-${hardFilters.location.text}`,
        label: hardFilters.location.text,
        kind: "location",
        value: hardFilters.location.text,
      });
    }
    if (hardFilters.offerType?.value) {
      chips.push({
        id: `hard-offer-${hardFilters.offerType.value}`,
        label: String(hardFilters.offerType.value),
        kind: "offerType",
        value: hardFilters.offerType.value,
      });
    }
    if (hardFilters.propertyType?.value) {
      chips.push({
        id: `hard-property-${hardFilters.propertyType.value}`,
        label: String(hardFilters.propertyType.value),
        kind: "propertyType",
        value: hardFilters.propertyType.value,
      });
    }
    if (hardFilters.rooms?.exact !== undefined) {
      chips.push({
        id: `hard-rooms-${hardFilters.rooms.exact}`,
        label: `T${hardFilters.rooms.exact}`,
        kind: "rooms",
        value: hardFilters.rooms.exact,
      });
    }
    if (hardFilters.baths?.exact !== undefined) {
      chips.push({
        id: `hard-baths-${hardFilters.baths.exact}`,
        label: `${hardFilters.baths.exact} WC`,
        kind: "baths",
        value: hardFilters.baths.exact,
      });
    }
    if (hardFilters.price?.min !== undefined) {
      chips.push({
        id: `hard-minPrice-${hardFilters.price.min}`,
        label: `≥ €${formatListingPrice(hardFilters.price.min)}`,
        kind: "minPrice",
        value: hardFilters.price.min,
      });
    }
    if (hardFilters.price?.max !== undefined) {
      chips.push({
        id: `hard-maxPrice-${hardFilters.price.max}`,
        label: `≤ €${formatListingPrice(hardFilters.price.max)}`,
        kind: "maxPrice",
        value: hardFilters.price.max,
      });
    }
    if (hardFilters.area?.min !== undefined) {
      chips.push({
        id: `hard-minArea-${hardFilters.area.min}`,
        label: `≥ ${hardFilters.area.min} m²`,
        kind: "minArea",
        value: hardFilters.area.min,
      });
    }
    const seen = new Set<string>();
    return chips.filter((chip) => {
      if (seen.has(chip.label)) return false;
      seen.add(chip.label);
      return true;
    });
  }, [searchIntent]);

  const quietHints = [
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
    "zona tranquila",
    "zona calma",
    "ambiente tranquilo",
    "residencial",
  ];
  const natureHints = [
    "natureza",
    "jardim",
    "parque",
    "verde",
    "campo",
    "rios",
    "rio",
    "serra",
  ];
  const centralHints = [
    "central",
    "centro",
    "baixa",
    "downtown",
    "cais",
    "histórico",
    "historico",
  ];
  const nightlifeHints = [
    "vida noturna",
    "vida nocturna",
    "bares",
    "restaurantes",
    "noite",
    "movimento",
    "boemia",
    "boémia",
    "centro",
    "central",
    "baixa",
  ];

  const includesAny = (text: string, items: string[]) =>
    items.some((item) => text.includes(item));

  const extractEmbeddingChips = (text?: string | null) => {
    if (!text) return [];
    const lines = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const vibeMap: Record<string, string> = {
      residencial_calma: "Zona calma (residencial)",
      urbana_animada: "Zona animada",
      urbana_equilibrada: "Zona equilibrada",
      mista: "Zona mista",
    };
    const intentLabelMap: Record<string, string> = {
      vida_a_pe: "Vida a pé",
      transporte_publico: "Transportes",
      comercio_dia_a_dia: "Comércio diário",
      restaurantes_cafes: "Restaurantes e cafés",
      vida_noturna: "Vida noturna",
      parques_verde: "Áreas verdes",
      escolas_familia: "Escolas e família",
      universidade_estudante: "Universidade",
      saude_conveniencia: "Saúde e conveniência",
      esporte_bem_estar: "Bem‑estar",
      acesso_rodoviario: "Acesso rodoviário",
      compras_shopping: "Compras",
      cultura_lazer: "Cultura e lazer",
      servicos_essenciais: "Serviços essenciais",
      perto_do_metro: "Perto do metro",
      perto_do_comboio: "Perto do comboio",
      perto_da_praia: "Perto da praia",
    };
    const intentIconMap: Record<string, JSX.Element> = {
      vida_a_pe: <Footprints className="h-3.5 w-3.5" />,
      transporte_publico: <Bus className="h-3.5 w-3.5" />,
      comercio_dia_a_dia: <Store className="h-3.5 w-3.5" />,
      restaurantes_cafes: <Utensils className="h-3.5 w-3.5" />,
      vida_noturna: <Moon className="h-3.5 w-3.5" />,
      parques_verde: <Leaf className="h-3.5 w-3.5" />,
      escolas_familia: <GraduationCap className="h-3.5 w-3.5" />,
      universidade_estudante: <BookOpen className="h-3.5 w-3.5" />,
      saude_conveniencia: <Hospital className="h-3.5 w-3.5" />,
      esporte_bem_estar: <Dumbbell className="h-3.5 w-3.5" />,
      acesso_rodoviario: <MapPin className="h-3.5 w-3.5" />,
      compras_shopping: <ShoppingBag className="h-3.5 w-3.5" />,
      cultura_lazer: <Sparkles className="h-3.5 w-3.5" />,
      servicos_essenciais: <Pill className="h-3.5 w-3.5" />,
      perto_do_metro: <Train className="h-3.5 w-3.5" />,
      perto_do_comboio: <Train className="h-3.5 w-3.5" />,
      perto_da_praia: <MapPin className="h-3.5 w-3.5" />,
    };
    const vibeIconMap: Record<string, JSX.Element> = {
      residencial_calma: <Home className="h-3.5 w-3.5" />,
      urbana_animada: <Sparkles className="h-3.5 w-3.5" />,
      urbana_equilibrada: <MapPin className="h-3.5 w-3.5" />,
      mista: <MapPin className="h-3.5 w-3.5" />,
    };

    let vibeLabel: string | null = null;
    let vibeIcon: JSX.Element | null = null;
    const intents = new Set<string>();

    lines.forEach((line) => {
      if (line.startsWith("vibe:")) {
        const key = line.replace("vibe:", "").trim();
        vibeLabel = vibeMap[key] ?? null;
        vibeIcon = vibeIconMap[key] ?? null;
        return;
      }
      if (line.startsWith("intenção:")) {
        const key = line.replace("intenção:", "").trim();
        const base = key.split("_").slice(0, -1).join("_");
        if (intentLabelMap[base]) intents.add(base);
      }
    });

    const ordered = [
      "vida_a_pe",
      "transporte_publico",
      "comercio_dia_a_dia",
      "restaurantes_cafes",
      "parques_verde",
      "escolas_familia",
      "universidade_estudante",
      "saude_conveniencia",
      "esporte_bem_estar",
      "vida_noturna",
      "compras_shopping",
      "cultura_lazer",
      "acesso_rodoviario",
      "perto_do_metro",
      "perto_do_comboio",
      "perto_da_praia",
      "servicos_essenciais",
    ];

    const chips: Array<{ label: string; icon: JSX.Element | null }> = [];
    if (vibeLabel) chips.push({ label: vibeLabel, icon: vibeIcon });
    ordered.forEach((key) => {
      if (intents.has(key)) {
        chips.push({ label: intentLabelMap[key], icon: intentIconMap[key] ?? null });
      }
    });

    const deduped = new Map<string, { label: string; icon: JSX.Element | null }>();
    chips.forEach((chip) => {
      if (!deduped.has(chip.label)) deduped.set(chip.label, chip);
    });

    return Array.from(deduped.values()).slice(0, 4);
  };

  const buildMatchReasons = (listing: ListingView, parsed: ParsedFilters | null) => {
    if (!parsed && !preferenceKeywords.length) return [];
    const text = [
      listing.title,
      listing.description,
      listing.details,
      listing.location,
      listing.address,
      listing.tags.join(" "),
      listing.features.join(" "),
    ]
      .join(" ")
      .toLowerCase();
    const reasons: string[] = [];

    if (parsed?.ambience === "quiet" && includesAny(text, quietHints)) {
      reasons.push("Zona tranquila");
    }
    if (parsed?.ambience === "nightlife" && includesAny(text, nightlifeHints)) {
      reasons.push("Vida noturna por perto");
    }
    if (parsed?.setting === "nature" && includesAny(text, natureHints)) {
      reasons.push("Perto da natureza");
    }
    if (parsed?.setting === "central" && includesAny(text, centralHints)) {
      reasons.push("Bem localizado");
    }

    const matchingKeywords = [
      ...(parsed?.keywords ?? []),
      ...preferenceKeywords,
    ].filter((keyword) => text.includes(keyword.toLowerCase()));

    matchingKeywords.forEach((keyword) => {
      if (reasons.length < 3) {
        reasons.push(`Inclui ${keyword}`);
      }
    });

    return reasons.slice(0, 3);
  };

  const buildMismatchReasons = (
    listing: ListingView,
    parsed: ParsedFilters | null
  ) => {
    if (!parsed && !preferenceKeywords.length) return [];
    const text = [
      listing.title,
      listing.description,
      listing.details,
      listing.location,
      listing.address,
      listing.tags.join(" "),
      listing.features.join(" "),
    ]
      .join(" ")
      .toLowerCase();
    const reasons: string[] = [];

    if (parsed?.ambience === "quiet" && includesAny(text, nightlifeHints)) {
      reasons.push("Zona com movimento");
    }
    if (parsed?.setting === "nature" && includesAny(text, centralHints)) {
      reasons.push("Zona central");
    }
    if (parsed?.ambience === "nightlife" && includesAny(text, quietHints)) {
      reasons.push("Zona tranquila");
    }
    if (parsed?.setting === "central" && includesAny(text, natureHints)) {
      reasons.push("Perto da natureza");
    }

    const requestedKeywords = [
      ...(parsed?.keywords ?? []),
      ...preferenceKeywords,
    ].map((item) => item.toLowerCase());
    requestedKeywords.forEach((keyword) => {
      if (!text.includes(keyword) && reasons.length < 3) {
        reasons.push(`Sem ${keyword}`);
      }
    });

    return reasons.slice(0, 3);
  };
  const mapConfig = useMemo(() => {
    if (filters.districts.length === 1) {
      const districtKey = filters.districts[0].toLowerCase();
      if (cityMapConfig[districtKey]) {
        return cityMapConfig[districtKey];
      }
    }
    return portugalMapConfig;
  }, [filters.districts, searchInput]);

  const mergeUnique = (items: ListingView[]) => {
    const map = new Map<string, ListingView>();
    items.forEach((item) => map.set(item.id, item));
    return Array.from(map.values());
  };

  const filterChips = useMemo(() => {
    const keywordSeen = new Set<string>();
    const chips: Array<{
      id: string;
      label: string;
      kind:
        | "district"
        | "room"
        | "keyword"
        | "parsedKeyword"
        | "preference"
        | "offerType"
        | "minPrice"
        | "maxPrice"
        | "intent"
        | "propertyType"
        | "parsedMinPrice"
        | "parsedMaxPrice";
      value: string | number;
    }> = [];
    filters.districts.forEach((district) => {
      chips.push({
        id: `district-${district}`,
        label: district,
        kind: "district",
        value: district,
      });
    });
    filters.rooms.forEach((room) => {
      chips.push({
        id: `room-${room}`,
        label: room,
        kind: "room",
        value: room,
      });
    });
    filters.keywords.forEach((keyword) => {
      const key = keyword.toLowerCase();
      if (keywordSeen.has(key)) return;
      keywordSeen.add(key);
      chips.push({
        id: `keyword-${keyword}`,
        label: keyword,
        kind: "keyword",
        value: keyword,
      });
    });
    (parsedFilters?.keywords ?? [])
      .filter(
        (keyword) =>
          !excludedParsedKeywords.some(
            (item) => item.toLowerCase() === keyword.toLowerCase()
          )
      )
      .forEach((keyword) => {
      const key = keyword.toLowerCase();
      if (keywordSeen.has(key)) return;
      keywordSeen.add(key);
      chips.push({
        id: `parsedKeyword-${keyword}`,
        label: keyword,
        kind: "parsedKeyword",
        value: keyword,
      });
    });
    (parsedFilters?.propertyTypes ?? [])
      .filter(
        (propertyType) =>
          !excludedParsedPropertyTypes.some(
            (item) => item.toLowerCase() === propertyType.toLowerCase()
          )
      )
      .forEach((propertyType) => {
        const key = propertyType.toLowerCase();
        if (keywordSeen.has(key)) return;
        keywordSeen.add(key);
        chips.push({
          id: `propertyType-${propertyType}`,
          label: propertyType,
          kind: "propertyType",
          value: propertyType,
        });
      });
    preferenceKeywords.forEach((keyword) => {
      const key = keyword.toLowerCase();
      if (keywordSeen.has(key)) return;
      keywordSeen.add(key);
      chips.push({
        id: `preference-${keyword}`,
        label: `Preferência: ${getPreferenceLabel(keyword)}`,
        kind: "preference",
        value: keyword,
      });
    });
    if (filters.minPrice) {
      chips.push({
        id: `minPrice-${filters.minPrice}`,
        label: `mais de ${formatPriceSuggestion(filters.minPrice)} €`,
        kind: "minPrice",
        value: filters.minPrice,
      });
    } else if (parsedFilters?.minPrice && !excludeParsedMinPrice) {
      chips.push({
        id: `parsedMinPrice-${parsedFilters.minPrice}`,
        label: `mais de ${formatPriceSuggestion(parsedFilters.minPrice)} €`,
        kind: "parsedMinPrice",
        value: parsedFilters.minPrice,
      });
    }
    if (filters.offerType) {
      chips.push({
        id: `offerType-${filters.offerType}`,
        label: filters.offerType,
        kind: "offerType",
        value: filters.offerType,
      });
    }
    if (filters.maxPrice) {
      chips.push({
        id: `maxPrice-${filters.maxPrice}`,
        label: `até ${formatPriceSuggestion(filters.maxPrice)} €`,
        kind: "maxPrice",
        value: filters.maxPrice,
      });
    } else if (parsedFilters?.maxPrice && !excludeParsedMaxPrice) {
      chips.push({
        id: `parsedMaxPrice-${parsedFilters.maxPrice}`,
        label: `até ${formatPriceSuggestion(parsedFilters.maxPrice)} €`,
        kind: "parsedMaxPrice",
        value: parsedFilters.maxPrice,
      });
    }
    if (parsedFilters?.intent) {
      chips.push({
        id: `intent-${parsedFilters.intent}`,
        label: parsedFilters.intent === "comprar" ? "Venda" : "Arrendamento",
        kind: "intent",
        value: parsedFilters.intent,
      });
    }
    return chips;
  }, [
    filters,
    preferenceKeywords,
    parsedFilters,
    excludedParsedKeywords,
    excludedParsedPropertyTypes,
    excludeParsedMinPrice,
    excludeParsedMaxPrice,
  ]);

  const parsePriceInput = (value: string) => {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed) return null;
    const raw = trimmed.replace(/[^\d.,km]/g, "");
    const hasK = raw.includes("k");
    const hasM = raw.includes("m");
    const numeric = hasK || hasM
      ? Number(raw.replace(",", ".").replace(/[^\d.]/g, ""))
      : Number(raw.replace(/[^\d]/g, ""));
    if (Number.isNaN(numeric)) return null;
    if (hasM) return Math.round(numeric * 1_000_000);
    return Math.round(hasK ? numeric * 1000 : numeric);
  };

  const applyChipEdit = (
    chip: (typeof filterChips)[number],
    nextValue: string
  ) => {
    const trimmed = nextValue.trim();
    if (!trimmed) {
      removeChip(chip);
      return;
    }
    if (chip.kind === "district") {
      setFilters((current) => ({
        ...current,
        districts: current.districts.map((item) =>
          item === chip.value ? trimmed : item
        ),
      }));
      return;
    }
    if (chip.kind === "room") {
      const match = trimmed.match(/\d+/);
      const roomNumber = match ? Number(match[0]) : null;
      const normalized =
        trimmed.toUpperCase().startsWith("T") && roomNumber !== null
          ? roomNumber >= 4
            ? "T4+"
            : `T${roomNumber}`
          : roomNumber !== null
            ? roomNumber >= 4
              ? "T4+"
              : `T${roomNumber}`
            : trimmed.toUpperCase();
      setFilters((current) => ({
        ...current,
        rooms: current.rooms.map((item) =>
          item === chip.value ? normalized : item
        ),
      }));
      return;
    }
    if (chip.kind === "keyword") {
      setFilters((current) => ({
        ...current,
        keywords: current.keywords.map((item) =>
          item === chip.value ? trimmed : item
        ),
      }));
      return;
    }
    if (chip.kind === "parsedKeyword") {
      setFilters((current) => ({
        ...current,
        keywords: Array.from(new Set([...current.keywords, trimmed])),
      }));
      return;
    }
    if (chip.kind === "preference") {
      setPreferenceKeywords((current) =>
        current.map((item) => (item === chip.value ? trimmed : item))
      );
      return;
    }
    if (chip.kind === "minPrice") {
      const parsed = parsePriceInput(trimmed);
      setFilters((current) => ({
        ...current,
        minPrice: parsed ?? current.minPrice,
      }));
      return;
    }
    if (chip.kind === "maxPrice") {
      const parsed = parsePriceInput(trimmed);
      setFilters((current) => ({
        ...current,
        maxPrice: parsed ?? current.maxPrice,
      }));
      return;
    }
    if (chip.kind === "offerType") {
      const normalized =
        trimmed.toLowerCase().includes("venda") ? "Venda" : "Arrendamento";
      setFilters((current) => ({
        ...current,
        offerType: normalized,
      }));
      return;
    }
    if (chip.kind === "intent") {
      const cleaned = stripIntentTerms(searchInput);
      const nextQuery = cleaned ? `${cleaned} ${trimmed}` : trimmed;
      setSearchInput(nextQuery);
      setLastQuery(nextQuery);
    }
  };

  const searchSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const items = messages
      .filter((message) => message.role === "user")
      .map((message) => message.text.trim())
      .filter(Boolean)
      .reverse()
      .filter((text) => {
        if (seen.has(text)) return false;
        seen.add(text);
        return true;
      });
    if (!searchInput.trim()) return items.slice(0, 5);
    const query = searchInput.toLowerCase();
    return items
      .filter((text) => text.toLowerCase().includes(query))
      .slice(0, 5);
  }, [messages, searchInput]);

  const removeChip = (chip: (typeof filterChips)[number]) => {
    const updateQueryFromFilters = (
      nextFilters: Filters,
      nextPreferences?: string[]
    ) => {
      const summary = buildSummaryWithParsed(
        nextFilters,
        parsedFilters,
        undefined,
        undefined,
        excludedParsedKeywords,
        excludedParsedPropertyTypes,
        excludeParsedMinPrice,
        excludeParsedMaxPrice
      );
      setSearchInput(summary);
      setLastQuery(summary);
    };
    if (chip.kind === "district") {
      setFilters((current) => {
        const nextFilters = {
          ...current,
          districts: current.districts.filter((item) => item !== chip.value),
        };
        const city = String(chip.value);
        const cleaned = searchInput
          .replace(new RegExp(`\\b${city}\\b`, "gi"), "")
          .replace(/\s{2,}/g, " ")
          .replace(/,\s*,/g, ",")
          .replace(/\s+,/g, ",")
          .replace(/,\s+/g, ", ")
          .trim();
        const nextQuery =
          cleaned ||
          buildSummaryWithParsed(
            nextFilters,
            parsedFilters,
            city,
            undefined,
            excludedParsedKeywords,
            excludedParsedPropertyTypes,
            excludeParsedMinPrice,
            excludeParsedMaxPrice
          );
        setSearchInput(nextQuery);
        setLastQuery(nextQuery);
        return nextFilters;
      });
      return;
    }
    if (chip.kind === "room") {
      setFilters((current) => {
        const nextFilters = {
          ...current,
          rooms: current.rooms.filter((item) => item !== chip.value),
        };
        const summary = buildSummaryWithParsed(
          nextFilters,
          parsedFilters,
          undefined,
          String(chip.value),
          excludedParsedKeywords,
          excludedParsedPropertyTypes,
          excludeParsedMinPrice,
          excludeParsedMaxPrice
        );
        setSearchInput(summary);
        setLastQuery(summary);
        return nextFilters;
      });
      return;
    }
    if (chip.kind === "keyword") {
      setFilters((current) => {
        const nextFilters = {
          ...current,
          keywords: current.keywords.filter((item) => item !== chip.value),
        };
        updateQueryFromFilters(nextFilters);
        return nextFilters;
      });
      return;
    }
    if (chip.kind === "parsedKeyword") {
      setFilters((current) => {
        const nextFilters = {
          ...current,
          keywords: current.keywords.filter((item) => item !== chip.value),
        };
        const term = String(chip.value);
        setExcludedParsedKeywords((prev) =>
          prev.includes(term) ? prev : [...prev, term]
        );
        const cleaned = stripTermFromQuery(searchInput, term);
        const summary =
          cleaned ||
          buildSummaryWithParsed(
            nextFilters,
            parsedFilters,
            undefined,
            undefined,
            [...excludedParsedKeywords, term],
            excludedParsedPropertyTypes,
            excludeParsedMinPrice,
            excludeParsedMaxPrice
          );
        setSearchInput(summary);
        setLastQuery(summary);
        return nextFilters;
      });
      return;
    }
    if (chip.kind === "preference") {
      setPreferenceKeywords((current) => {
        const nextPreferences = current.filter((item) => item !== chip.value);
        updateQueryFromFilters(filters, nextPreferences);
        return nextPreferences;
      });
      return;
    }
    if (chip.kind === "minPrice") {
      setFilters((current) => {
        const nextFilters = { ...current, minPrice: undefined };
        const cleaned = stripPriceTerms(searchInput);
        const summary =
          cleaned ||
          buildSummaryWithParsed(
            nextFilters,
            parsedFilters,
            undefined,
            undefined,
            excludedParsedKeywords,
            excludedParsedPropertyTypes,
            excludeParsedMinPrice,
            excludeParsedMaxPrice
          );
        setSearchInput(summary);
        setLastQuery(summary);
        return nextFilters;
      });
      return;
    }
    if (chip.kind === "maxPrice") {
      setFilters((current) => {
        const nextFilters = { ...current, maxPrice: undefined };
        const cleaned = stripPriceTerms(searchInput);
        const summary =
          cleaned ||
          buildSummaryWithParsed(
            nextFilters,
            parsedFilters,
            undefined,
            undefined,
            excludedParsedKeywords,
            excludedParsedPropertyTypes,
            excludeParsedMinPrice,
            excludeParsedMaxPrice
          );
        setSearchInput(summary);
        setLastQuery(summary);
        return nextFilters;
      });
      return;
    }
    if (chip.kind === "offerType") {
      setFilters((current) => {
        const nextFilters = { ...current, offerType: undefined };
        const cleaned = stripIntentTerms(searchInput);
        const summary =
          cleaned ||
          buildSummaryWithParsed(
            nextFilters,
            parsedFilters,
            undefined,
            undefined,
            excludedParsedKeywords,
            excludedParsedPropertyTypes,
            excludeParsedMinPrice,
            excludeParsedMaxPrice
          );
        setSearchInput(summary);
        setLastQuery(summary);
        return nextFilters;
      });
      return;
    }
    if (chip.kind === "parsedMinPrice") {
      setExcludeParsedMinPrice(true);
      const cleaned = stripPriceTerms(searchInput);
      const summary =
        cleaned ||
        buildSummaryWithParsed(
          filters,
          parsedFilters,
          undefined,
          undefined,
          excludedParsedKeywords,
          excludedParsedPropertyTypes,
          true,
          excludeParsedMaxPrice
        );
      setSearchInput(summary);
      setLastQuery(summary);
      return;
    }
    if (chip.kind === "parsedMaxPrice") {
      setExcludeParsedMaxPrice(true);
      const cleaned = stripPriceTerms(searchInput);
      const summary =
        cleaned ||
        buildSummaryWithParsed(
          filters,
          parsedFilters,
          undefined,
          undefined,
          excludedParsedKeywords,
          excludedParsedPropertyTypes,
          excludeParsedMinPrice,
          true
        );
      setSearchInput(summary);
      setLastQuery(summary);
      return;
    }
    if (chip.kind === "intent") {
      const cleaned = stripIntentTerms(searchInput);
      const nextQuery = cleaned || buildSummary(filters);
      setSearchInput(nextQuery);
      setLastQuery(nextQuery);
      return;
    }
    if (chip.kind === "propertyType") {
      const term = String(chip.value);
      setExcludedParsedPropertyTypes((prev) =>
        prev.includes(term) ? prev : [...prev, term]
      );
      const cleaned = stripTermFromQuery(searchInput, term);
      const summary =
        cleaned ||
        buildSummaryWithParsed(
          filters,
          parsedFilters,
          undefined,
          undefined,
          excludedParsedKeywords,
          [...excludedParsedPropertyTypes, term],
          excludeParsedMinPrice,
          excludeParsedMaxPrice
        );
      setSearchInput(summary);
      setLastQuery(summary);
    }
  };

  const visibleResults = useMemo(() => {
    if (!mapBounds) return results;
    return results.filter((listing) => {
      const [lng, lat] = listing.coordinates;
      return (
        lat <= mapBounds.north &&
        lat >= mapBounds.south &&
        lng <= mapBounds.east &&
        lng >= mapBounds.west
      );
    });
  }, [mapBounds, results]);
  const mapCountLabel = visibleResults.length || total;

  const suggestedRoomOptions = useMemo(() => {
    const roomCounts = new Set<number>();
    results.forEach((listing) => {
      const count = parseRoomsCount(listing.details);
      if (count !== null) roomCounts.add(count);
    });
    const sorted = Array.from(roomCounts).sort((a, b) => a - b);
    return sorted
      .map((count) => (count >= 4 ? "T4+" : `T${count}`))
      .filter((value, index, self) => self.indexOf(value) === index)
      .slice(0, 4);
  }, [results]);

  const offerTypeSuggestion = useMemo(() => {
    let saleCount = 0;
    let rentCount = 0;
    results.forEach((listing) => {
      const value = listing.offerType?.toLowerCase() ?? "";
      if (value.includes("venda")) {
        saleCount += 1;
        return;
      }
      if (
        value.includes("arrendamento") ||
        value.includes("alug") ||
        value.includes("renda")
      ) {
        rentCount += 1;
      }
    });
    if (saleCount === 0 && rentCount === 0) return "Arrendamento";
    return rentCount >= saleCount ? "Arrendamento" : "Venda";
  }, [results]);

  const fallbackSuggestions = useMemo(() => {
    const city = parsedFilters?.city ?? filters.districts[0] ?? "Lisboa";
    const room =
      parsedFilters?.rooms !== undefined
        ? `T${parsedFilters.rooms}`
        : suggestedRoomOptions[0] ?? "T2";
    const maxPrice = parsedFilters?.maxPrice ?? filters.maxPrice ?? 1200;
    const activeQuery = (lastQuery ?? searchInput).toLowerCase();
    const hasRooms =
      filters.rooms.length > 0 ||
      parsedFilters?.rooms !== undefined ||
      /\bt\s?\d/.test(activeQuery) ||
      /\d+\s?quartos?/.test(activeQuery);
    const hasPrice =
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      parsedFilters?.minPrice !== undefined ||
      parsedFilters?.maxPrice !== undefined ||
      extractPrices(activeQuery).length > 0;
    const hasOfferType =
      parsedFilters?.intent !== undefined ||
      /arrend|alug|renda/.test(activeQuery) ||
      /venda|comprar|compra/.test(activeQuery);

    const suggestions: string[] = [];
    if (!hasPrice) suggestions.push(`até ${formatPriceSuggestion(maxPrice)} €`);
    if (!hasRooms) suggestions.push(`${room} em ${city}`);
    if (!hasOfferType) {
      suggestions.push(offerTypeSuggestion);
      suggestions.push(offerTypeSuggestion === "Venda" ? "Arrendamento" : "Venda");
    }
    if (!suggestions.includes("com varanda")) suggestions.push("com varanda");
    const extraSuggestions = [
      "com garagem",
      "perto do metro",
      "com elevador",
      "com jardim",
      "mobilado",
      "renovado",
      "novo",
      "vista mar",
      "vista cidade",
      "cozinha equipada",
      "open space",
    ];
    extraSuggestions.forEach((item) => {
      if (!suggestions.includes(item)) suggestions.push(item);
    });

    const unique = Array.from(new Set(suggestions));
    return unique.filter((item) => {
      const lowered = item.toLowerCase();
      return !searchInput.toLowerCase().includes(lowered);
    });
  }, [
    filters.districts,
    filters.maxPrice,
    filters.minPrice,
    filters.rooms.length,
    lastQuery,
    offerTypeSuggestion,
    parsedFilters,
    searchInput,
    suggestedRoomOptions,
  ]);

  const contextSuggestions = fallbackSuggestions;
  const promptTerms = useMemo(() => {
    const base = (lastQuery ?? searchInput).trim();
    return new Set(extractTerms(base));
  }, [lastQuery, searchInput]);
  const filteredSuggestions = useMemo(
    () =>
      contextSuggestions.filter((suggestion) => {
        const terms = extractTerms(suggestion);
        return !terms.some((term) => promptTerms.has(term));
      }),
    [contextSuggestions, promptTerms]
  );
  const visibleSuggestionChips = useMemo(
    () => filteredSuggestions.slice(0, 8),
    [filteredSuggestions]
  );

  const examplePrompts = useMemo(() => {
    const city = parsedFilters?.city ?? filters.districts[0] ?? "Lisboa";
    return [
      `T2 em ${city} até 1200€`,
      `T1 perto do metro em ${city}`,
      `Casa com varanda e estacionamento em ${city}`,
    ];
  }, [filters.districts, parsedFilters]);

  const getSearchMode = () => {
    const hasHard =
      filters.districts.length > 0 ||
      filters.rooms.length > 0 ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.keywords.length > 0 ||
      !!parsedFilters?.city ||
      parsedFilters?.rooms !== undefined ||
      parsedFilters?.minPrice !== undefined ||
      parsedFilters?.maxPrice !== undefined ||
      parsedFilters?.baths !== undefined ||
      parsedFilters?.minArea !== undefined ||
      parsedFilters?.maxArea !== undefined;
    const hasSemantic = semanticDetected;
    if (hasHard && hasSemantic) return "hybrid";
    if (hasHard) return "hard";
    if (hasSemantic) return "semantic";
    return "hard";
  };

const displayLabelByCategoryKey: Record<string, string> = {
    playground: "Opções de playground por perto",
    pharmacy: "Opções de farmácia por perto",
    health: "Opções de saúde por perto",
    school: "Opções de escolas por perto",
    shopping: "Opções de shopping por perto",
    retail: "Opções de comércio por perto",
    entertainment: "Opções de lazer por perto",
    park: "Opções de parques por perto",
    metro: "Opções de transporte público por perto",
    gym: "Opções de ginásio por perto",
    supermarket: "Opções de supermercado por perto",
    restaurant: "Opções de restaurantes por perto",
    bar: "Opções de bares por perto",
    nightlife: "Opções de vida noturna por perto",
};

const preferenceLabelMap: Record<string, string> = {
  bom_para_familia: "Bom para família",
  perto_de_transportes: "Perto de transportes",
  zona_tranquila: "Zona tranquila",
  boa_valorizacao: "Boa valorização",
  centro_movimentado: "Centro movimentado",
  custo_beneficio: "Bom custo-benefício",
};

const getPreferenceLabel = (value: string) => preferenceLabelMap[value] ?? value;

const limboPreferenceCategoryMap: Record<string, string[]> = {
  bom_para_familia: ["school", "park", "supermarket"],
  perto_de_transportes: ["metro"],
  zona_tranquila: ["park"],
  centro_movimentado: ["restaurant", "bar", "nightlife"],
  boa_valorizacao: ["shopping", "retail"],
  custo_beneficio: ["retail", "supermarket"],
};
  const poiCategoryIconMap: Record<string, JSX.Element> = {
    playground: <Baby className="h-4 w-4" />,
    pharmacy: <Pill className="h-4 w-4" />,
    health: <Hospital className="h-4 w-4" />,
    school: <GraduationCap className="h-4 w-4" />,
    shopping: <ShoppingBag className="h-4 w-4" />,
    retail: <Store className="h-4 w-4" />,
    entertainment: <MapPin className="h-4 w-4" />,
    park: <TreePine className="h-4 w-4" />,
    metro: <Train className="h-4 w-4" />,
    gym: <Dumbbell className="h-4 w-4" />,
    supermarket: <Store className="h-4 w-4" />,
    restaurant: <Utensils className="h-4 w-4" />,
    bar: <GlassWater className="h-4 w-4" />,
    nightlife: <Moon className="h-4 w-4" />,
  };
  const formatDistance = (meters: number) => {
    if (!Number.isFinite(meters) || meters <= 0) return null;
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(1)} km`;
  };
  const formatWalkTime = (meters: number) => {
    if (!Number.isFinite(meters) || meters <= 0) return null;
    const minutes = Math.max(1, Math.round(meters / 80));
    return `${minutes} min a pé`;
  };
  const formatDriveTime = (meters: number) => {
    if (!Number.isFinite(meters) || meters <= 0) return null;
    const minutes = Math.max(1, Math.round(meters / 417));
    return `${minutes} min de carro`;
  };


  const isGenericPromptQuery = (value: string) => {
    const lower = normalizeText(value);
    if (!lower) return false;
    const hasCity = districts.some((district) =>
      lower.includes(district.toLowerCase())
    );
    const hasRooms =
      /\bt\s?\d+\b/.test(lower) ||
      /\b\d+\s*(quartos?|bedrooms?)\b/.test(lower);
    const hasPrice = /\d+/.test(lower);
    const hasNear = /\b(perto|proximo|pr[oó]ximo|near|close)\b/.test(lower);
    const hasIntentWords =
      /\b(tranquil|tranquila|tranquilo|calm|calma|residencial|zona|animad|vida noturna|parque|metro|transportes|escola|universidade|praia)\b/.test(
        lower
      );
    return !(hasCity || hasRooms || hasPrice || hasNear || hasIntentWords);
  };

  const fetchListings = async (
    nextPage: number,
    replace = false,
    queryOverrideParam?: string
  ) => {
    const params = new URLSearchParams();
    const activeQuery = (
      queryOverrideParam ??
      queryOverride ??
      urlOverrideQuery ??
      lastQuery ??
      urlQuery ??
      initialQuery ??
      ""
    ).trim();
    const urlDrivenQuery = (urlOverrideQuery ?? urlQuery ?? initialQuery ?? "").trim();
    const shouldApplyGenericPrefs =
      genericPrefs.length > 0 &&
      isGenericPromptQuery(activeQuery) &&
      preferenceKeywords.length === 0;
    if (filters.districts.length) {
      params.set("city", filters.districts.join(","));
    }
    if (filters.minPrice) params.set("minPrice", String(filters.minPrice));
    if (filters.maxPrice) params.set("maxPrice", String(filters.maxPrice));
    if (filters.rooms.length) params.set("rooms", filters.rooms.join(","));
    if (filters.keywords.length) params.set("keywords", filters.keywords.join(","));
    if (filters.offerType) params.set("offerType", filters.offerType);
    if (filters.propertyType) params.set("propertyType", filters.propertyType);
    if (typeof filters.baths === "number") params.set("baths", String(filters.baths));
    if (typeof filters.minArea === "number")
      params.set("minArea", String(filters.minArea));
    if (typeof filters.maxArea === "number")
      params.set("maxArea", String(filters.maxArea));
    if (typeof filters.floor === "number") params.set("floor", String(filters.floor));
    if (typeof filters.yearBuilt === "number")
      params.set("yearBuilt", String(filters.yearBuilt));
    if (filters.energy) params.set("energy", filters.energy);
    if (typeof filters.condoFeeMin === "number")
      params.set("condoFeeMin", String(filters.condoFeeMin));
    if (typeof filters.condoFeeMax === "number")
      params.set("condoFeeMax", String(filters.condoFeeMax));
    if (typeof filters.imiMin === "number") params.set("imiMin", String(filters.imiMin));
    if (typeof filters.imiMax === "number") params.set("imiMax", String(filters.imiMax));
    if (filters.features?.length) params.set("features", filters.features.join(","));
    if (filters.status) params.set("status", filters.status);
    if (typeof filters.featured === "boolean")
      params.set("featured", filters.featured ? "true" : "false");
    const combinedPreferences = shouldApplyGenericPrefs
      ? Array.from(new Set([...preferenceKeywords, ...genericPrefs]))
      : preferenceKeywords;
    if (combinedPreferences.length) {
      params.set(
        "preferences",
        combinedPreferences.map(getPreferenceLabel).join(",")
      );
    }
    if (activeQuery && useSemanticSearch) params.set("q", activeQuery);
    params.set("page", String(nextPage));
    params.set("limit", String(PAGE_SIZE));
    params.set("mode", useSemanticSearch ? "auto" : "hard");
    if (debugMode) params.set("debug", "1");
    const requestKey = params.toString();
    if (loading) return;
    if (lastRequestRef.current === requestKey) return;
    lastRequestRef.current = requestKey;
    setLoading(true);
    setFetchError(false);

    try {
      const response = await fetch(`/api/search/listings?${params.toString()}`);
      if (!response.ok) throw new Error("fetch failed");
      const data = (await response.json()) as {
        intent?: SearchIntent;
        intentForCard?: {
          intentVersion?: "v1";
          lifestyleIntents?: Record<string, number>;
          propertyIntents?: Record<string, number>;
          must?: Array<{
            type?: string;
            featureKey?: string;
            operator?: string;
            value?: number;
            weight?: number;
          }>;
          should?: Array<{
            type?: string;
            featureKey?: string;
            operator?: string;
            value?: number;
            weight?: number;
          }>;
          avoid?: Array<{
            type?: string;
            featureKey?: string;
            operator?: string;
            value?: number;
            weight?: number;
          }>;
          requiredPropertyFeatures?: string[];
          preferredPropertyFeatures?: string[];
          avoidedPropertyFeatures?: string[];
        } | null;
        promptIntent?: {
          intentions: Array<{ key: string; label: string }>;
        };
        summary?: {
          title: string | null;
          subtitle: string | null;
          notAvailable?: string[];
          notMatched?: string[];
          ignoredTerms?: string[];
          overall?: {
            matchedAny: string[];
            missingAll: string[];
            notAvailable: string[];
            notMatched: string[];
          };
        } | null;
        results: Array<{
          listing: ListingView;
          coverage?: ListingView["coverage"];
          matchScore: number;
          semanticScore: number;
          vectorScore?: number | null;
          hardScore: number;
          intentMatchScore?: number;
          poiSemanticScore?: number;
          poiMatches?: string[];
          poiMatchesByCategory?: Record<
            string,
            Array<{ name: string; distance: number }>
          >;
          reasons: string[];
          explanationLabel: string;
          explanationDetail: string;
        }>;
        hasMore: boolean;
        parsedFilters?: ParsedFilters | null;
        mode?: "hard" | "semantic" | "hybrid" | "auto";
        semanticQuery?: string;
        needsFeedback?: boolean;
        intentOptions?: string[];
        suggestedIntents?: string[];
        blocked?: boolean;
        blockedReason?: string | null;
        suggestedPrompt?: string | null;
        needsClarification?: boolean;
        genericPrompt?: boolean;
        outOfDomain?: boolean;
        domain?: "real_estate" | "non_domain";
        language?: "pt" | "en" | "unknown";
        normalizedQuery?: string;
        debugQuery?: unknown;
      };
      setResults((current) => {
        const nextItems = replace
          ? data.results.map((item) => ({
              ...item.listing,
              coverage: item.coverage ?? null,
              matchScore: item.matchScore,
              semanticScore: item.semanticScore,
              vectorScore: item.vectorScore ?? null,
              hardScore: item.hardScore,
              intentMatchScore: item.intentMatchScore ?? null,
              poiSemanticScore: item.poiSemanticScore ?? null,
              poiMatches: item.poiMatches ?? undefined,
              poiMatchesByCategory: item.poiMatchesByCategory ?? undefined,
              reasons: item.reasons,
              explanationLabel: item.explanationLabel,
              explanationDetail: item.explanationDetail,
            }))
          : [
              ...current,
              ...data.results.map((item) => ({
                ...item.listing,
                coverage: item.coverage ?? null,
                matchScore: item.matchScore,
                semanticScore: item.semanticScore,
                vectorScore: item.vectorScore ?? null,
                hardScore: item.hardScore,
                intentMatchScore: item.intentMatchScore ?? null,
                poiSemanticScore: item.poiSemanticScore ?? null,
                poiMatches: item.poiMatches ?? undefined,
                poiMatchesByCategory: item.poiMatchesByCategory ?? undefined,
                reasons: item.reasons,
                explanationLabel: item.explanationLabel,
                explanationDetail: item.explanationDetail,
              })),
            ];
        return mergeUnique(nextItems);
      });
      if (replace) {
        setSearchIntent(data.intent ?? null);
        setIntentForCard(data.intentForCard ?? null);
        setPromptIntent(data.promptIntent ?? null);
        setSearchSummary(data.summary ?? null);
        setParsedFilters(data.parsedFilters ?? null);
        setDebugQuery(data.debugQuery ?? null);
        setSemanticQuery(data.semanticQuery ?? "");
        setNormalizedQuery(data.normalizedQuery ?? null);
        setResponseLanguage(data.language ?? null);
        setResponseDomain(data.domain ?? null);
        setSemanticDetected(Boolean(data.mode && data.mode !== "hard"));
        setSearchMode(
          data.mode === "auto" || !data.mode ? "none" : data.mode
        );
        setNeedsFeedback(Boolean(data.needsFeedback));
        setIntentOptions(data.intentOptions ?? []);
        setSuggestedIntents(data.suggestedIntents ?? []);
        const normalizedQuery = activeQuery.trim().toLowerCase();
        const lastSeen =
          lastFeedbackQuery ??
          (typeof window !== "undefined"
            ? window.sessionStorage.getItem("limboFeedback:lastQuery")
            : null);
        const shouldForcePrompt =
          Boolean(data.needsFeedback) &&
          Boolean(data.genericPrompt) &&
          genericPrefs.length === 0;
        setShowFeedbackPrompt(
          shouldForcePrompt
            ? true
            : !lastSeen || normalizedQuery !== lastSeen.toLowerCase()
        );
        setBlockedSearch(Boolean(data.blocked || data.outOfDomain));
        setBlockedSuggestion(data.suggestedPrompt ?? null);
        setGenericPrompt(Boolean(data.genericPrompt));
        if (data.mode !== undefined && activeQuery !== semanticSyncRef.current) {
          semanticSyncRef.current = activeQuery;
        }
      }
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch {
      setFetchError(true);
      if (!hasRedirectedRef.current) {
        hasRedirectedRef.current = true;
        router.replace("/");
      }
    } finally {
      setLoading(false);
    }
  };

  const parseIntParam = (value?: string) => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.round(parsed) : undefined;
  };

  const applyTraditionalFilters = () => {
    const city = traditionalForm.city.trim();
    const roomsValue = traditionalForm.rooms.trim();
    const minPrice = parseNumberWithSuffix(traditionalForm.minPrice.trim());
    const maxPrice = parseNumberWithSuffix(traditionalForm.maxPrice.trim());
    const offerType = traditionalForm.offerType.trim();
    const keywords = traditionalForm.keywords
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    setFilters({
      districts: city ? [city] : [],
      rooms: roomsValue
        ? [roomsValue.startsWith("T") ? roomsValue : `T${roomsValue}`]
        : [],
      offerType:
        offerType === "Venda" || offerType === "Arrendamento"
          ? offerType
          : undefined,
      keywords,
      minPrice: minPrice ?? undefined,
      maxPrice: maxPrice ?? undefined,
    });
    setLastQuery(null);
  };

  const syncUrlParams = (
    overrideQuery?: string | null,
    overrideFilters?: Filters,
    overridePreferences?: string[]
  ) => {
    const params = new URLSearchParams();
    const activeQuery = (
      searchInput.trim() || urlQuery || initialQuery || ""
    ).trim();
    const activeOverride =
      overrideQuery ?? queryOverride ?? urlOverrideQuery ?? null;
    const activeFilters = overrideFilters ?? filters;
    const activePreferences = overridePreferences ?? preferenceKeywords;
    if (activeQuery) params.set("q", activeQuery);
    if (activeOverride) params.set("overrides", JSON.stringify({ q: activeOverride }));
    if (activeFilters.districts.length) {
      params.set("city", activeFilters.districts.join(","));
    }
    if (activeFilters.minPrice) {
      params.set("minPrice", String(activeFilters.minPrice));
    }
    if (activeFilters.maxPrice) {
      params.set("maxPrice", String(activeFilters.maxPrice));
    }
    if (activeFilters.rooms.length) {
      params.set("rooms", activeFilters.rooms.join(","));
    }
    if (activeFilters.keywords.length) {
      params.set("keywords", activeFilters.keywords.join(","));
    }
    if (activeFilters.offerType) {
      params.set("offerType", activeFilters.offerType);
    }
    if (activeFilters.propertyType) {
      params.set("propertyType", activeFilters.propertyType);
    }
    if (typeof activeFilters.baths === "number") {
      params.set("baths", String(activeFilters.baths));
    }
    if (typeof activeFilters.minArea === "number") {
      params.set("minArea", String(activeFilters.minArea));
    }
    if (typeof activeFilters.maxArea === "number") {
      params.set("maxArea", String(activeFilters.maxArea));
    }
    if (typeof activeFilters.floor === "number") {
      params.set("floor", String(activeFilters.floor));
    }
    if (typeof activeFilters.yearBuilt === "number") {
      params.set("yearBuilt", String(activeFilters.yearBuilt));
    }
    if (activeFilters.energy) {
      params.set("energy", activeFilters.energy);
    }
    if (typeof activeFilters.condoFeeMin === "number") {
      params.set("condoFeeMin", String(activeFilters.condoFeeMin));
    }
    if (typeof activeFilters.condoFeeMax === "number") {
      params.set("condoFeeMax", String(activeFilters.condoFeeMax));
    }
    if (typeof activeFilters.imiMin === "number") {
      params.set("imiMin", String(activeFilters.imiMin));
    }
    if (typeof activeFilters.imiMax === "number") {
      params.set("imiMax", String(activeFilters.imiMax));
    }
    if (activeFilters.features?.length) {
      params.set("features", activeFilters.features.join(","));
    }
    if (activeFilters.status) {
      params.set("status", activeFilters.status);
    }
    if (typeof activeFilters.featured === "boolean") {
      params.set("featured", activeFilters.featured ? "true" : "false");
    }
    if (activePreferences.length) {
      params.set(
        "preferences",
        activePreferences.map(getPreferenceLabel).join(",")
      );
    }
    if (sortBy && sortBy !== "relevance") params.set("sort", sortBy);
    if (!useSemanticSearch) params.set("search", "traditional");
    if (debugMode) params.set("debug", "1");
    const queryString = params.toString();
    router.replace(queryString ? `/imoveis?${queryString}` : "/imoveis");
  };

  useEffect(() => {
    if (hasEmptyQueryParam && !hasRedirectedRef.current) {
      hasRedirectedRef.current = true;
      router.replace("/");
      return;
    }
    fetchListings(1, true);
  }, [filters, useSemanticSearch, preferenceKeywords, lastQuery, sortBy]);

  useEffect(() => {
    if (filtersInitializedRef.current) return;
    const hasUrlFilters =
      urlCity ||
      urlRooms ||
      urlMinPrice ||
      urlMaxPrice ||
      urlKeywords ||
      urlOfferType ||
      urlPropertyType ||
      urlBaths ||
      urlMinArea ||
      urlMaxArea ||
      urlFloor ||
      urlYearBuilt ||
      urlEnergy ||
      urlCondoFeeMin ||
      urlCondoFeeMax ||
      urlImiMin ||
      urlImiMax ||
      urlFeatures ||
      urlStatus ||
      urlFeatured;
    if (!hasUrlFilters) return;
    filtersInitializedRef.current = true;
    setFilters({
      districts: urlCity ? [urlCity] : [],
      rooms: urlRooms
        ? urlRooms.split(",").map((room) => room.trim()).filter(Boolean)
        : [],
      offerType:
        urlOfferType === "Venda" || urlOfferType === "Arrendamento"
          ? urlOfferType
          : undefined,
      propertyType: urlPropertyType || undefined,
      baths: parseIntParam(urlBaths),
      minArea: parseIntParam(urlMinArea),
      maxArea: parseIntParam(urlMaxArea),
      floor: parseIntParam(urlFloor),
      yearBuilt: parseIntParam(urlYearBuilt),
      energy: urlEnergy || undefined,
      condoFeeMin: parseIntParam(urlCondoFeeMin),
      condoFeeMax: parseIntParam(urlCondoFeeMax),
      imiMin: parseIntParam(urlImiMin),
      imiMax: parseIntParam(urlImiMax),
      features: urlFeatures
        ? urlFeatures.split(",").map((item) => item.trim()).filter(Boolean)
        : undefined,
      status: urlStatus || undefined,
      featured: urlFeatured
        ? urlFeatured.toLowerCase() === "true"
        : undefined,
      keywords: urlKeywords
        ? urlKeywords.split(",").map((item) => item.trim()).filter(Boolean)
        : [],
      minPrice: urlMinPrice ? parseNumberWithSuffix(urlMinPrice) ?? undefined : undefined,
      maxPrice: urlMaxPrice ? parseNumberWithSuffix(urlMaxPrice) ?? undefined : undefined,
    });
  }, [
    urlCity,
    urlRooms,
    urlMinPrice,
    urlMaxPrice,
    urlKeywords,
    urlOfferType,
    urlPropertyType,
    urlBaths,
    urlMinArea,
    urlMaxArea,
    urlFloor,
    urlYearBuilt,
    urlEnergy,
    urlCondoFeeMin,
    urlCondoFeeMax,
    urlImiMin,
    urlImiMax,
    urlFeatures,
    urlStatus,
    urlFeatured,
  ]);

  useEffect(() => {
    if (useSemanticSearch) return;
    setTraditionalForm({
      city: filters.districts[0] ?? urlCity,
      rooms: filters.rooms[0] ?? urlRooms,
      offerType: filters.offerType ?? urlOfferType,
      minPrice: filters.minPrice ? String(filters.minPrice) : urlMinPrice,
      maxPrice: filters.maxPrice ? String(filters.maxPrice) : urlMaxPrice,
      keywords: filters.keywords.join(", ") || urlKeywords,
    });
  }, [
    useSemanticSearch,
    filters.districts,
    filters.rooms,
    filters.offerType,
    filters.minPrice,
    filters.maxPrice,
    filters.keywords,
    urlCity,
    urlRooms,
    urlOfferType,
    urlMinPrice,
    urlMaxPrice,
    urlKeywords,
  ]);

  useEffect(() => {
    const current = (lastQuery ?? urlQuery ?? initialQuery ?? "").trim();
    setSearchInput(current);
  }, [initialQuery, lastQuery, urlQuery]);

  useEffect(() => {
    if (!urlSyncRef.current) {
      urlSyncRef.current = true;
      return;
    }
    syncUrlParams();
  }, [filters, preferenceKeywords, sortBy, lastQuery, useSemanticSearch]);


  useEffect(() => {
    if (initialQueryApplied.current) return;
    const trimmed = urlQuery || initialQuery?.trim();
    if (!trimmed) return;
    initialQueryApplied.current = true;
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text: trimmed },
    ]);
    setLastQuery(trimmed);
  }, [initialQuery, urlQuery]);

  useEffect(() => {
    if (!typingActive || searchInput.trim()) {
      setTypingText("");
      return;
    }
    let index = 0;
    let char = 0;
    let forward = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = () => {
      const current = promptExamples[index] ?? "";
      if (forward) {
        char += 1;
        if (char >= current.length) {
          forward = false;
          timer = setTimeout(tick, 1300);
          setTypingText(current);
          return;
        }
      } else {
        char -= 1;
        if (char <= 0) {
          forward = true;
          index = (index + 1) % promptExamples.length;
          timer = setTimeout(tick, 400);
          setTypingText("");
          return;
        }
      }
      setTypingText(current.slice(0, char));
      timer = setTimeout(tick, forward ? 48 : 28);
    };

    timer = setTimeout(tick, 600);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [promptExamples, searchInput, typingActive]);

  const handleStartRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = "pt-PT";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onerror = () => setIsRecording(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setSearchInput(transcript);
        setLastQuery(transcript);
      }
    };
    recognition.start();
  };

  const handleQuickSearch = (override?: string) => {
    const next = (override ?? searchInput).trim();
    setShowSuggestions(false);
    setQueryOverride(null);
    if (!next) {
      setFilters({ districts: [], rooms: [], keywords: [] });
      setPreferenceKeywords([]);
      setLastQuery(null);
      syncUrlParams("");
    } else {
      if (useSemanticSearch) {
        setFilters({ districts: [], rooms: [], keywords: [] });
        setPreferenceKeywords([]);
        setExcludedParsedKeywords([]);
        setExcludedParsedPropertyTypes([]);
        setExcludeParsedMinPrice(false);
        setExcludeParsedMaxPrice(false);
        setMessages((current) => [
          ...current,
          { id: crypto.randomUUID(), role: "user", text: next },
        ]);
        setLastQuery(next);
        syncUrlParams(next);
        if (override !== undefined) {
          setSearchInput(next);
        }
        return;
      }
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "user", text: next },
      ]);
      applyMessage(next, { reset: true });
      syncUrlParams(next);
    }
    if (override !== undefined) {
      setSearchInput(next);
    }
  };

  const buildSuggestionQuery = (suggestion: string) => {
    const base = searchInput.trim();
    if (!base) return suggestion;
    if (base.toLowerCase().includes(suggestion.toLowerCase())) return base;
    return `${base} ${suggestion}`.trim();
  };

  const removeHardFilterFromQuery = (
    chip: (typeof hardFilterChips)[number]
  ) => {
    const base = searchInput.trim();
    if (!base) return base;
    if (chip.kind === "location") {
      return stripTermFromQuery(base, String(chip.value));
    }
    if (chip.kind === "rooms") {
      const value = Number(chip.value);
      return cleanupQuery(
        stripTermFromQuery(base, `T${value}`)
          .replace(new RegExp(`\\b${value}\\s*quartos?\\b`, "gi"), "")
      );
    }
    if (chip.kind === "baths") {
      const value = Number(chip.value);
      return cleanupQuery(
        base
          .replace(new RegExp(`\\b${value}\\s*wc\\b`, "gi"), "")
          .replace(new RegExp(`\\b${value}\\s*casas?\\s*de\\s*banho\\b`, "gi"), "")
      );
    }
    if (chip.kind === "minPrice") {
      return stripPriceTerm(base, Number(chip.value), "min");
    }
    if (chip.kind === "maxPrice") {
      return stripPriceTerm(base, Number(chip.value), "max");
    }
    if (chip.kind === "minArea") {
      return stripAreaTerm(base, Number(chip.value));
    }
    if (chip.kind === "offerType" || chip.kind === "propertyType") {
      return stripTermFromQuery(base, String(chip.value));
    }
    return base;
  };

  const handleSuggestionChipClick = (suggestion: string) => {
    const next = buildSuggestionQuery(suggestion);
    setSearchInput(next);
    handleQuickSearch(next);
    setSuggestionIteration((current) => current + 1);
  };

  const applySuggestionOverride = (overrideQuery: string) => {
    setQueryOverride(overrideQuery);
    fetchListings(1, true, overrideQuery);
    syncUrlParams(overrideQuery);
    setSuggestionIteration((current) => current + 1);
  };

  const removeIntentFromQuery = (base: string, intentKey: string) => {
    const termsMap: Record<string, string[]> = {
      vida_noturna: ["vida noturna", "noite", "bares", "bar", "balada", "noturno"],
      restaurantes_cafes: ["restaurantes", "restaurante", "cafes", "cafe", "café"],
      zona_animada: ["zona animada", "animado", "animada", "movimento", "vida urbana"],
      zona_calma: ["zona calma", "calmo", "calma", "tranquilo", "tranquila", "sossegado"],
      perto_do_metro: ["perto do metro", "metro", "metrô"],
      perto_de_transportes: ["transportes", "autocarro", "ônibus", "onibus", "comboio", "trem"],
      vida_a_pe: ["a pe", "a pé", "caminhar"],
      parques_verde: ["parque", "parques", "verde", "jardim"],
      escolas_familia: ["escola", "escolas", "creche"],
      universidade_estudante: ["universidade", "faculdade", "estudante"],
      saude_conveniencia: ["farmacia", "farmácia", "hospital", "saude", "saúde", "farmácias", "pharmacy", "pharmacia"],
      compras_shopping: ["shopping", "centro comercial"],
      cultura_lazer: ["cinema", "teatro", "museu"],
      ruido_trafego: ["transito", "trânsito", "rodovia", "autoestrada", "avenida"],
    };
    const terms = termsMap[intentKey] ?? [];
    let next = base;
    terms.forEach((term) => {
      next = stripTermFromQuery(next, term);
    });
    return cleanupQuery(next);
  };

  const suggestionActions = useMemo(() => {
    if (visibleResults.length > 2) return [];
    const base = searchInput.trim();
    const suggestions: Array<{ id: string; label: string; onClick: () => void }> = [];

    const softPriority = [
      "vida_noturna",
      "restaurantes_cafes",
      "zona_animada",
      "perto_do_metro",
      "perto_de_transportes",
      "vida_a_pe",
      "parques_verde",
      "escolas_familia",
      "universidade_estudante",
      "saude_conveniencia",
      "compras_shopping",
      "cultura_lazer",
      "zona_calma",
    ];
    const softToRemove =
      promptIntent?.intentions.find((intent) => softPriority.includes(intent.key)) ?? null;
    if (softToRemove) {
      suggestions.push({
        id: `suggestion-remove-${softToRemove.key}`,
        label: `Remover critério: ${softToRemove.label}`,
        onClick: () => {
          const next = removeIntentFromQuery(base, softToRemove.key);
          applySuggestionOverride(next);
        },
      });
    }

    const hardFilters = searchIntent?.hardFilters;
    if (hardFilters?.price?.max !== undefined) {
      const newMax = Math.round(hardFilters.price.max * 1.25);
      const next = cleanupQuery(
        `${stripPriceTerm(base, hardFilters.price.max, "max")} até ${newMax}`
      );
      suggestions.push({
        id: "suggestion-relax-price",
        label: `Aumentar orçamento para €${formatListingPrice(newMax)}`,
        onClick: () => applySuggestionOverride(next),
      });
    } else if (hardFilters?.area?.min !== undefined) {
      const next = stripAreaTerm(base, hardFilters.area.min);
      suggestions.push({
        id: "suggestion-relax-area",
        label: "Remover critério: área mínima",
        onClick: () => applySuggestionOverride(next),
      });
    } else if (hardFilters?.rooms?.exact !== undefined || hardFilters?.baths?.exact !== undefined) {
      const chip = hardFilterChips.find((item) =>
        ["rooms", "baths"].includes(item.kind)
      );
      if (chip) {
        const next = removeHardFilterFromQuery(chip);
        suggestions.push({
          id: `suggestion-relax-${chip.kind}`,
          label: `Remover critério: ${chip.label}`,
          onClick: () => applySuggestionOverride(next),
        });
      }
    }

    const city = parsedFilters?.city;
    const propertyType = parsedFilters?.propertyTypes?.[0];
    if (city || propertyType) {
      const label = city && propertyType
        ? `Ver apenas ${city} + ${propertyType}`
        : city
          ? `Ver apenas ${city}`
          : `Ver apenas ${propertyType}`;
      const next = cleanupQuery([city, propertyType].filter(Boolean).join(" "));
      suggestions.push({
        id: "suggestion-city-type",
        label,
        onClick: () => applySuggestionOverride(next),
      });
    } else {
      suggestions.push({
        id: "suggestion-country",
        label: "Ver tudo em Portugal",
        onClick: () => applySuggestionOverride(""),
      });
    }

    return suggestions.slice(0, 3);
  }, [
    visibleResults.length,
    searchInput,
    promptIntent,
    searchIntent,
    parsedFilters,
    hardFilterChips,
  ]);

  const handleFeedbackSubmit = async (selectedIntents: string[]) => {
    if (!limboLearningEnabled && !needsFeedback) return;
    try {
      if (genericPrompt) {
        if (session?.user?.id) {
          await fetch("/api/user-preferences", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ queryText: searchInput, selectedIntents }),
          });
        } else if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "genericPromptPrefs",
            JSON.stringify(selectedIntents)
          );
        }
        setGenericPrefs(selectedIntents);
      } else {
        await fetch("/api/limbo-feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ queryText: searchInput, selectedIntents }),
        });
      }
    } finally {
      const normalizedQuery = searchInput.trim().toLowerCase();
      setLastFeedbackQuery(normalizedQuery);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          "limboFeedback:lastQuery",
          normalizedQuery
        );
      }
      setShowFeedbackPrompt(false);
    }
  };

  useEffect(() => {
    if (session?.user?.id) {
      fetch("/api/user-preferences")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data.intents)) {
            setGenericPrefs(data.intents);
          }
        })
        .catch(() => {});
      return;
    }
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem("genericPromptPrefs");
      if (stored) {
        try {
          const intents = JSON.parse(stored);
          if (Array.isArray(intents)) setGenericPrefs(intents);
        } catch {
          // ignore
        }
      }
    }
  }, [session?.user?.id]);

  const handleFeedbackSkip = () => {
    const normalizedQuery = searchInput.trim().toLowerCase();
    setLastFeedbackQuery(normalizedQuery);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(
        "limboFeedback:lastQuery",
        normalizedQuery
      );
    }
    setShowFeedbackPrompt(false);
  };

  const handleFavorite = async (listingId: string, isFavorited?: boolean) => {
    try {
      if (isFavorited) {
        await fetch(`/api/favorites/${listingId}`, { method: "DELETE" });
      } else {
        await fetch(`/api/favorites`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingId }),
        });
      }
      setResults((current) =>
        current.map((item) =>
          item.id === listingId
            ? { ...item, isFavorited: !isFavorited }
            : item
        )
      );
    } catch {
      // ignore
    }
  };

  const applyMessage = (text: string, options?: { reset?: boolean }) => {
    const lower = text.toLowerCase();

    if (lower.includes("limpar") || lower.includes("reset")) {
      const cleared: Filters = { districts: [], rooms: [], keywords: [] };
      setFilters(cleared);
      setPreferenceKeywords([]);
      setExcludedParsedKeywords([]);
      setExcludedParsedPropertyTypes([]);
      setExcludeParsedMinPrice(false);
      setExcludeParsedMaxPrice(false);
      setLastQuery(null);
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: "Filtros limpos. Quer procurar algo especifico?",
        },
      ]);
      return;
    }

    const nextFilters: Filters = options?.reset
      ? { districts: [], rooms: [], keywords: [] }
      : { ...filters };
    if (options?.reset) {
      setPreferenceKeywords([]);
      setExcludedParsedKeywords([]);
      setExcludedParsedPropertyTypes([]);
      setExcludeParsedMinPrice(false);
      setExcludeParsedMaxPrice(false);
    }
    setLastQuery(text);
    const prefersSemantic =
      /prefer[eê]nci|preferencial|de prefer[êe]ncia|ideal|seria bom|prioridade/.test(
        lower
      );

    const foundDistricts = districts.filter((district) =>
      lower.includes(district.toLowerCase())
    );
    if (foundDistricts.length) {
      nextFilters.districts = Array.from(new Set(foundDistricts));
    }

    const foundRooms = roomOptions.filter((room) =>
      lower.includes(room.toLowerCase())
    );
    if (foundRooms.length) {
      nextFilters.rooms = Array.from(
        new Set([...nextFilters.rooms, ...foundRooms])
      );
    }

    const foundKeywords = keywordOptions.filter((keyword) =>
      lower.includes(keyword)
    );
    if (foundKeywords.length) {
      if (prefersSemantic) {
        setPreferenceKeywords((current) =>
          Array.from(new Set([...current, ...foundKeywords]))
        );
      } else {
        nextFilters.keywords = Array.from(
          new Set([...nextFilters.keywords, ...foundKeywords])
        );
      }
    }

    const prices = extractPrices(lower);
    const hasRoomToken = /\bt\s?\d/.test(lower) || /\d+\s?quartos?/.test(lower);
    const hasPriceHint =
      /€/.test(lower) ||
      /\d+\s?[km]/.test(lower) ||
      /\bmil\b/.test(lower) ||
      /milh[ãa]o/.test(lower) ||
      /milh[õo]es/.test(lower);
    const normalizedPrices = hasRoomToken
      ? prices.filter((value) => value > 10)
      : prices;
    const pickPrice = normalizedPrices.length
      ? Math.max(...normalizedPrices)
      : undefined;

    if (lower.includes("entre") && normalizedPrices.length >= 2) {
      nextFilters.minPrice = Math.min(normalizedPrices[0], normalizedPrices[1]);
      nextFilters.maxPrice = Math.max(normalizedPrices[0], normalizedPrices[1]);
    } else if (lower.includes("ate") || lower.includes("até") || lower.includes("max")) {
      if (pickPrice) nextFilters.maxPrice = pickPrice;
    } else if (lower.includes("mais de") || lower.includes("acima")) {
      if (pickPrice) nextFilters.minPrice = pickPrice;
    } else if (hasPriceHint && pickPrice) {
      nextFilters.maxPrice = pickPrice;
    }

    setFilters(nextFilters);
    setMessages((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        role: "assistant",
        text: buildSummary(nextFilters),
      },
    ]);
  };

  useEffect(() => {
    const container = listContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      if (
        loading ||
        !hasMore ||
        container.scrollTop + container.clientHeight < container.scrollHeight - 40
      ) {
        return;
      }
      fetchListings(page + 1);
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [loading, hasMore, page]);

  const detailQuery = (lastQuery ?? urlQuery ?? initialQuery ?? "").trim();
  const listingHref = (id: string) =>
    detailQuery ? `/imoveis/${id}?q=${encodeURIComponent(detailQuery)}` : `/imoveis/${id}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-0 overflow-y-auto lg:overflow-hidden">
      <section className="sticky top-0 z-20 border-y border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between md:hidden">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-slate-400">
              Filtros
            </p>
            <p className="text-sm font-semibold text-zinc-800">
              Ajustar busca
            </p>
          </div>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 text-[11px] font-semibold text-zinc-700 shadow-sm"
            onClick={() => setShowMobileHeader((current) => !current)}
            aria-expanded={showMobileHeader}
          >
            <Menu className="h-4 w-4" />
            {showMobileHeader ? "Fechar" : "Abrir"}
          </button>
        </div>
        <div
          className={cn(
            "flex flex-col gap-3 lg:flex-row lg:items-center",
            useSemanticSearch
              ? "flex"
              : showMobileHeader
                ? "flex"
                : "hidden md:flex",
            "md:mt-0",
            "mt-3 md:flex"
          )}
        >
          {!useSemanticSearch ? (
            <div className="relative flex flex-1 flex-col gap-2 rounded-2xl border border-zinc-200 bg-white p-2.5 text-sm text-zinc-700 shadow-sm md:p-3">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
                <input
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none md:col-span-2 md:text-sm"
                  placeholder="Cidade"
                  value={traditionalForm.city}
                  onChange={(event) =>
                    setTraditionalForm((current) => ({
                      ...current,
                      city: event.target.value,
                    }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") applyTraditionalFilters();
                  }}
                />
                <select
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none md:text-sm"
                  value={traditionalForm.offerType}
                  onChange={(event) =>
                    setTraditionalForm((current) => ({
                      ...current,
                      offerType: event.target.value,
                    }))
                  }
                >
                  <option value="">Negócio</option>
                  <option value="Venda">Venda</option>
                  <option value="Arrendamento">Arrendamento</option>
                </select>
                <select
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none md:text-sm"
                  value={traditionalForm.rooms}
                  onChange={(event) =>
                    setTraditionalForm((current) => ({
                      ...current,
                      rooms: event.target.value,
                    }))
                  }
                >
                  <option value="">Tipologia</option>
                  <option value="T0">T0</option>
                  <option value="T1">T1</option>
                  <option value="T2">T2</option>
                  <option value="T3">T3</option>
                  <option value="T4+">T4+</option>
                </select>
                <input
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none md:text-sm"
                  placeholder="Preço mín."
                  value={traditionalForm.minPrice}
                  onChange={(event) =>
                    setTraditionalForm((current) => ({
                      ...current,
                      minPrice: event.target.value,
                    }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") applyTraditionalFilters();
                  }}
                />
                <input
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none md:text-sm"
                  placeholder="Preço máx."
                  value={traditionalForm.maxPrice}
                  onChange={(event) =>
                    setTraditionalForm((current) => ({
                      ...current,
                      maxPrice: event.target.value,
                    }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") applyTraditionalFilters();
                  }}
                />
                <button
                  type="button"
                  className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 md:text-sm"
                  onClick={applyTraditionalFilters}
                >
                  Aplicar
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs outline-none md:text-sm"
                  placeholder="Características (ex.: garagem, elevador)"
                  value={traditionalForm.keywords}
                  onChange={(event) =>
                    setTraditionalForm((current) => ({
                      ...current,
                      keywords: event.target.value,
                    }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") applyTraditionalFilters();
                  }}
                />
                <button
                  type="button"
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                  onClick={() => {
                    setTraditionalForm({
                      city: "",
                      rooms: "",
                      offerType: "",
                      minPrice: "",
                      maxPrice: "",
                      keywords: "",
                    });
                    setFilters({ districts: [], rooms: [], keywords: [] });
                    setLastQuery(null);
                  }}
                >
                  Limpar
                </button>
                <button
                  type="button"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 md:hidden"
                  onClick={() => setShowMobileMenu(true)}
                  aria-label="Menu"
                >
                  <Menu className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="relative flex flex-1 items-center gap-2 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-sm text-zinc-600 shadow-sm md:gap-3 md:px-4 md:py-2">
              <Search className="h-4 w-4 text-zinc-400" />
              <div className="relative flex-1">
                {!searchInput && typingText ? (
                  <div className="pointer-events-none absolute left-0 top-0 text-xs text-zinc-400 md:text-sm">
                    {typingText}
                    <span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-zinc-300" />
                  </div>
                ) : null}
                <input
                  className="w-full bg-transparent text-xs outline-none md:text-sm"
                  placeholder=""
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  onFocus={() => {
                    setTypingActive(false);
                    setShowSuggestions(true);
                  }}
                  onBlur={() => {
                    setTypingActive(true);
                    setTimeout(() => setShowSuggestions(false), 120);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      setShowSuggestions(false);
                      handleQuickSearch();
                    }
                  }}
                />
              </div>
              <button
                type="button"
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${
                  isRecording ? "border-sky-400 bg-sky-50 text-sky-700" : "border-zinc-200 text-zinc-500"
                }`}
                onClick={handleStartRecording}
                aria-label="Falar o que procura"
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="group flex items-center gap-1.5 rounded-full border border-sky-200 bg-gradient-to-r from-sky-500 to-indigo-500 px-2 py-1 text-[10px] font-semibold text-white shadow-sm transition-transform duration-300 hover:-translate-y-0.5 md:px-3 md:py-1 md:text-[11px]"
                onClick={() => {
                  setShowSuggestions(false);
                  handleQuickSearch();
                }}
                aria-label="Buscar"
              >
                <Sparkles className="h-4 w-4 animate-pulse md:h-5 md:w-5" />
                <span className="hidden sm:inline">Buscar</span>
              </button>
              <button
                type="button"
                className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 md:hidden"
                onClick={() => setShowMobileMenu(true)}
                aria-label="Menu"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
        {false ? (
          <>
            <div className="mt-3 md:hidden">
              <div className="flex items-center gap-2">
                <div className="flex-1 overflow-x-auto">
                  <div className="flex items-center gap-2 pr-2">
                    {filterChips.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-[11px] font-semibold text-sky-700 shadow-sm"
                        onClick={() => {
                          setEditingChipId(chip.id);
                          setChipDraft(String(chip.value));
                          setShowMobileFilters(true);
                        }}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700"
                  onClick={() => setShowMobileFilters((current) => !current)}
                >
                  {`Filtros (${filterChips.length})`}
                </button>
              </div>
              {showMobileFilters ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {filterChips.map((chip) => (
                    <span
                      key={chip.id}
                      className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-[11px] font-semibold text-sky-700 shadow-sm"
                    >
                      {editingChipId === chip.id ? (
                        <input
                          className="w-28 bg-transparent text-[11px] font-semibold text-sky-700 outline-none"
                          value={chipDraft}
                          autoFocus
                          onChange={(event) => setChipDraft(event.target.value)}
                          onBlur={() => {
                            applyChipEdit(chip, chipDraft);
                            setEditingChipId(null);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              applyChipEdit(chip, chipDraft);
                              setEditingChipId(null);
                            }
                            if (event.key === "Escape") {
                              event.preventDefault();
                              setEditingChipId(null);
                            }
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          className="text-left text-sky-700"
                          onClick={() => {
                            setEditingChipId(chip.id);
                            setChipDraft(String(chip.value));
                          }}
                        >
                          {chip.label}
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-sky-500 hover:text-sky-700"
                        aria-label={`Remover ${chip.label}`}
                        onClick={() => removeChip(chip)}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="mt-3 hidden md:block">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                Ajustes da busca (clique para editar ou remover)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {filterChips.map((chip) => (
                  <span
                    key={chip.id}
                    className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-[11px] font-semibold text-sky-700 shadow-sm"
                  >
                    {editingChipId === chip.id ? (
                      <input
                        className="w-28 bg-transparent text-[11px] font-semibold text-sky-700 outline-none"
                        value={chipDraft}
                        autoFocus
                        onChange={(event) => setChipDraft(event.target.value)}
                        onBlur={() => {
                          applyChipEdit(chip, chipDraft);
                          setEditingChipId(null);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            applyChipEdit(chip, chipDraft);
                            setEditingChipId(null);
                          }
                          if (event.key === "Escape") {
                            event.preventDefault();
                            setEditingChipId(null);
                          }
                        }}
                      />
                    ) : (
                      <button
                        type="button"
                        className="text-left text-sky-700"
                        onClick={() => {
                          setEditingChipId(chip.id);
                          setChipDraft(String(chip.value));
                        }}
                      >
                        {chip.label}
                      </button>
                    )}
                    <button
                      type="button"
                      className="text-sky-500 hover:text-sky-700"
                      aria-label={`Remover ${chip.label}`}
                      onClick={() => removeChip(chip)}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : null}
      </section>

      <section
        className={cn(
          "flex flex-col gap-2 px-4",
          mobileTab === "map" ? "hidden md:flex" : ""
        )}
      >
        {blockedSearch ? (
          <div className="mt-1 rounded-2xl border border-amber-100 bg-amber-50/60 px-3 py-2 text-xs text-amber-700">
            <p className="font-semibold">
              Essa pesquisa não parece ser sobre imóveis.
            </p>
            {blockedSuggestion ? (
              <p className="mt-1 text-[11px] text-amber-700/80">
                Tente algo como: {blockedSuggestion} ou refine seu pedido abaixo.
              </p>
            ) : null}
          </div>
        ) : null}
        {hardFilterChips.length ? (
          <div className="mt-1 hidden rounded-2xl border border-sky-100 bg-sky-50/40 px-3 py-2 md:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-800/70">
              Com base no seu pedido
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {hardFilterChips.map((chip) => (
                <span
                  key={chip.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-800"
                >
                  {chip.label}
                  <button
                    type="button"
                    className="text-sky-500 hover:text-sky-700"
                    aria-label={`Remover ${chip.label}`}
                    onClick={() => {
                      const next = removeHardFilterFromQuery(chip);
                      setSearchInput(next);
                      handleQuickSearch(next);
                    }}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : null}
        {suggestionActions.length ? (
          <div className="hidden rounded-2xl border border-zinc-200 bg-white px-3 py-2 shadow-sm md:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Sugestões para ampliar resultados
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {suggestionActions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  type="button"
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:border-zinc-300 hover:text-zinc-900"
                  onClick={suggestion.onClick}
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]" />
            <p className="mt-1 mb-3 inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 shadow-sm">
              {total} {t("listings.resultsLabel")} · {visibleResults.length}{" "}
              <b>{t("listings.visibleLabel")}</b>
            </p>
          </div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-600">
            <button
              type="button"
              className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold text-zinc-600 shadow-sm"
              onClick={() => setShowParserModal(true)}
            >
              Parser JSON
            </button>
            <span className="rounded-full border border-sky-100 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
              {t("listings.sortBy")}
            </span>
            <button
              type="button"
              className="rounded-full border border-sky-100 bg-white px-3 py-1 text-xs font-semibold text-sky-700 shadow-sm md:hidden"
              onClick={() => setShowSortSheet(true)}
            >
              {sortLabels[sortBy]}
            </button>
            <select
              className="hidden rounded-full border border-sky-100 bg-white px-3 py-1 text-sm font-semibold text-sky-700 shadow-sm md:block"
              value={sortBy}
              onChange={(event) =>
                setSortBy(normalizeSort(event.target.value))
              }
            >
              <option value="relevance">{t("listings.bestResults")}</option>
              <option value="newest">Mais recentes</option>
              <option value="price_asc">Menor preço</option>
              <option value="price_desc">Maior preço</option>
            </select>
          </div>
        </div>
      </section>

      <div className="relative flex flex-1 flex-col gap-4 min-h-0 lg:block">
        <div
          className={cn(
            "relative h-[260px] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[40%]",
            mobileTab === "list" ? "hidden md:block" : "block",
            mobileTab === "map"
              ? "fixed inset-0 z-0 h-[100dvh] w-full md:static md:h-auto"
              : ""
          )}
        >
          {mobileTab === "map" ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center p-4 md:hidden">
              <button
                type="button"
                className="pointer-events-auto rounded-full border border-emerald-100 bg-white/95 px-4 py-2 text-xs font-semibold text-emerald-700 shadow-sm"
                onClick={() => setMobileTab("list")}
              >
                Voltar para lista
              </button>
            </div>
          ) : null}
          {showMap ? (
            <span className="absolute left-4 top-4 z-20 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm">
              Mapa ativo
            </span>
          ) : null}
          {showMap ? (
            <LazyMap
              className="map-shell h-full w-full"
              showMarker={false}
              center={mapConfig?.center}
              zoom={mapConfig?.zoom}
              selectedMarkerId={selectedMapId}
              onBoundsChanged={(nextBounds) => {
                setMapBounds(nextBounds);
              }}
              markers={visibleResults.map((listing) => ({
                id: listing.id,
                coordinates: listing.coordinates,
                label: listing.title,
                title: listing.title,
                price: listing.price,
                location: listing.location,
                offerLabel: (() => {
                  const value = listing.offerType?.toLowerCase() ?? "";
                  if (value.includes("venda")) return "Venda";
                  if (
                    value.includes("arrendamento") ||
                    value.includes("alug") ||
                    value.includes("renda")
                  ) {
                    return "Arrendamento";
                  }
                  return listing.offerType ?? "Arrendamento";
                })(),
                viewCount: listing.viewCount ?? undefined,
                image: listing.images?.[0] ?? null,
                images: listing.images ?? [],
                href: listingHref(listing.id),
              }))}
            />
          ) : (
            <div className="relative flex h-full w-full items-center justify-center bg-slate-100">
              <div className="absolute inset-0">
                <div
                  className="h-full w-full bg-cover bg-center opacity-60"
                  style={{
                    backgroundImage: "url(/mapa.png)",
                  }}
                />
                <div className="absolute inset-0 bg-white/20" />
              </div>
              <div className="relative z-10 flex flex-col items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-6 py-5 text-center shadow-lg">
                <p className="text-sm font-semibold text-zinc-700">
                  Navegue no mapa para explorar os imóveis disponíveis
                </p>
                <button
                  type="button"
                  className="rounded-full bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
                  onClick={() => setShowMap(true)}
                >
                  Mostrar mapa
                </button>
              </div>
            </div>
          )}
        </div>
        <section
          className={cn(
            "relative flex w-full flex-1 flex-col min-h-0 bg-white/92 backdrop-blur lg:absolute lg:inset-y-0 lg:left-0 lg:max-w-[60%]",
            mobileTab === "map" ? "hidden md:flex" : "flex"
          )}
        >
          <div
            ref={listContainerRef}
            className="scroll-sleek flex-1 overflow-y-auto p-4 pb-24 md:pb-4"
          >
            {fetchError ? (
              <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
                Falha ao carregar resultados. Redirecionando para a home...
              </div>
            ) : null}
            {searchSummary && searchInput.trim() ? (
              <div className="mb-4 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 text-xs text-slate-700 shadow-sm">
                {searchSummary.title ? (
                  <p className="text-[13px] font-semibold text-slate-900">
                    {searchSummary.title}
                  </p>
                ) : null}
                {searchSummary.subtitle ? (
                  <p className="mt-1 text-[12px] text-slate-600">
                    {searchSummary.subtitle}
                  </p>
                ) : null}
                
                {/*searchSummary.ignoredTerms?.length ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700">
                      Ignorado (ainda não suportado):
                    </span>
                    {renderSummaryChips(searchSummary.ignoredTerms, "neutral")}
                  </div>
                ) : null */}
                {/*searchSummary.notMatched?.length ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700">
                      Não encontramos evidência:
                    </span>
                    {renderSummaryChips(searchSummary.notMatched, "info")}
                  </div>
                ) : null*/}
              </div>
            ) : null}
            {loading ? (
              <div className="grid grid-cols-1 gap-3 md:gap-4 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`loading-${index}`}
                    className="animate-pulse space-y-3 bg-transparent"
                  >
                    <div className="h-52 w-full bg-zinc-200/60" />
                    <div className="space-y-2">
                      <div className="h-3 w-24 bg-zinc-200/60" />
                      <div className="h-4 w-full bg-zinc-200/60" />
                      <div className="h-3 w-32 bg-zinc-200/60" />
                      <div className="h-3 w-40 bg-zinc-200/60" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleResults.length ? (
              <div className="grid grid-cols-1 gap-3 md:gap-4 sm:grid-cols-2">
                {visibleResults.map((listing) => {
                  const roomsCount = parseRoomsCount(listing.details);
                  const bathsCount = parseBathsCount(listing.details);
                  const poiMatchesByCategory = listing.poiMatchesByCategory ?? {};
                  const poiCategoryLinks = Object.keys(poiMatchesByCategory)
                    .filter((key) => Array.isArray(poiMatchesByCategory[key]) && poiMatchesByCategory[key].length > 0)
                    .map((key) => ({
                      key,
                      label: displayLabelByCategoryKey[key] ?? key,
                    }));
                  const offerTypeValue = listing.offerType?.toLowerCase() ?? "";
                  const isSale = offerTypeValue.includes("venda");
                  const distances: Record<string, number> = {};
                  const counts: Record<string, number> = {};
                  Object.entries(poiMatchesByCategory).forEach(([category, items]) => {
                    if (!Array.isArray(items) || !items.length) return;
                    const mapping = categoryToFeatureKeys[category];
                    if (!mapping) return;
                    const closest = [...items].sort((a, b) => (a.distance ?? 999999) - (b.distance ?? 999999))[0];
                    if (mapping.minKey && typeof closest?.distance === "number") {
                      distances[mapping.minKey] = closest.distance;
                    }
                    if (mapping.countKey) counts[mapping.countKey] = items.length;
                  });

                  const featurePool = [
                    ...(listing.features ?? []),
                    ...(listing.tags ?? []),
                    listing.title ?? "",
                  ]
                    .join(" ")
                    .toLowerCase();
                  const flags: Record<string, boolean> = {
                    LISTING_HAS_VARANDA:
                      featurePool.includes("varanda") || featurePool.includes("terraco"),
                    LISTING_HAS_GARAGEM: featurePool.includes("garagem"),
                    LISTING_HAS_ELEVADOR: featurePool.includes("elevador"),
                    LISTING_HAS_PISCINA: featurePool.includes("piscina"),
                    LISTING_IS_MOBILADO:
                      featurePool.includes("mobilado") || featurePool.includes("mobiliado"),
                    LISTING_HAS_VISTA_MAR:
                      featurePool.includes("vista mar") || featurePool.includes("frente mar"),
                  };

                  const parsedForCard: CardAiParsedInput = {
                    lifestyleIntents: {},
                    propertyIntents: {},
                    must: [],
                    should: [],
                    avoid: [],
                    requiredPropertyFeatures: [],
                    preferredPropertyFeatures: [],
                    avoidedPropertyFeatures: [],
                  };

                  const rawIntent =
                    intentForCard && typeof intentForCard === "object"
                      ? intentForCard
                      : searchIntent?.debug?.raw &&
                          typeof searchIntent.debug.raw === "object" &&
                          !Array.isArray(searchIntent.debug.raw)
                        ? (searchIntent.debug.raw as {
                          must?: Array<{
                            type?: string;
                            featureKey?: string;
                            operator?: string;
                            value?: number;
                            weight?: number;
                          }>;
                          should?: Array<{
                            type?: string;
                            featureKey?: string;
                            operator?: string;
                            value?: number;
                            weight?: number;
                          }>;
                          avoid?: Array<{
                            type?: string;
                            featureKey?: string;
                            operator?: string;
                            value?: number;
                            weight?: number;
                          }>;
                          lifestyleIntents?: Record<string, number>;
                          propertyIntents?: Record<string, number>;
                          requiredPropertyFeatures?: string[];
                          preferredPropertyFeatures?: string[];
                          avoidedPropertyFeatures?: string[];
                        })
                        : null;

                  const hasRawRules =
                    Boolean(rawIntent?.must?.length) ||
                    Boolean(rawIntent?.should?.length) ||
                    Boolean(rawIntent?.avoid?.length) ||
                    Boolean(rawIntent?.requiredPropertyFeatures?.length) ||
                    Boolean(rawIntent?.preferredPropertyFeatures?.length) ||
                    Boolean(rawIntent?.avoidedPropertyFeatures?.length);

                  if (hasRawRules) {
                    parsedForCard.must = (rawIntent?.must ?? []).map((rule) => ({
                      type: "MUST",
                      featureKey: rule.featureKey,
                      operator: rule.operator,
                      value: rule.value,
                      weight: rule.weight,
                    }));
                    parsedForCard.should = (rawIntent?.should ?? []).map((rule) => ({
                      type: "SHOULD",
                      featureKey: rule.featureKey,
                      operator: rule.operator,
                      value: rule.value,
                      weight: rule.weight,
                    }));
                    parsedForCard.avoid = (rawIntent?.avoid ?? []).map((rule) => ({
                      type: "AVOID",
                      featureKey: rule.featureKey,
                      operator: rule.operator,
                      value: rule.value,
                      weight: rule.weight,
                    }));
                    parsedForCard.lifestyleIntents = rawIntent?.lifestyleIntents ?? {};
                    parsedForCard.propertyIntents = rawIntent?.propertyIntents ?? {};
                    parsedForCard.requiredPropertyFeatures =
                      rawIntent?.requiredPropertyFeatures ?? [];
                    parsedForCard.preferredPropertyFeatures =
                      rawIntent?.preferredPropertyFeatures ?? [];
                    parsedForCard.avoidedPropertyFeatures =
                      rawIntent?.avoidedPropertyFeatures ?? [];
                  } else {
                    const normalizedPrefValues = (searchIntent?.softPreferences ?? []).map((pref) =>
                      normalizeText(pref.value)
                    );
                    const hasQuietIntent =
                      normalizedPrefValues.some((value) =>
                        value.includes("tranquil") || value.includes("silencios")
                      ) || normalizedPrefValues.some((value) => value.includes("zona calma"));
                    const hasNightlifeIntent = normalizedPrefValues.some((value) =>
                      value.includes("vida noturna")
                    );

                    (searchIntent?.softPreferences ?? []).forEach((pref) => {
                      const featureKey = deriveFeatureKeyFromText(pref.value);
                      if (!featureKey) return;
                      const isNightlifeDistanceFeature =
                        featureKey === "FOOD_BAR_MIN_M" || featureKey === "FOOD_NIGHTCLUB_MIN_M";
                      let operator: "lte" | "gte" = featureKey.includes("_COUNT_") ? "gte" : "lte";
                      let value: number = featureKey.includes("_COUNT_") ? 1 : 1500;
                      if (isNightlifeDistanceFeature && hasQuietIntent) {
                        operator = "gte";
                        value = featureKey === "FOOD_BAR_MIN_M" ? 150 : 250;
                      } else if (isNightlifeDistanceFeature && hasNightlifeIntent) {
                        operator = "lte";
                        value = featureKey === "FOOD_BAR_MIN_M" ? 150 : 250;
                      }
                      parsedForCard.should?.push({
                        type: "SHOULD",
                        featureKey,
                        operator,
                        value,
                        weight: Math.max(1, Math.round((pref.weight ?? 1) * 2)),
                      });
                    });
                    (searchIntent?.mustNot ?? []).forEach((item) => {
                      const featureKey = deriveFeatureKeyFromText(item.value);
                      if (!featureKey) return;
                      parsedForCard.avoid?.push({
                        type: "AVOID",
                        featureKey,
                        operator: featureKey.includes("_COUNT_") ? "gte" : "lte",
                        value: featureKey.includes("_COUNT_") ? 3 : 500,
                        weight: 2,
                      });
                    });
                    const hardFeatures = searchIntent?.hardFilters.features?.values ?? [];
                    parsedForCard.requiredPropertyFeatures = hardFeatures.filter((value) =>
                      [
                        "varanda",
                        "terraco",
                        "garagem",
                        "elevador",
                        "mobilado",
                        "vista mar",
                        "piscina",
                      ].some((term) => normalizeText(value).includes(term))
                    );
                  }

                  const listingContext: CardAiListingContext = {
                    distances,
                    counts,
                    flags,
                    matchPercent: typeof listing.matchScore === "number" ? listing.matchScore : 0,
                  };
                  const aiSummary = buildCardAiSummary(parsedForCard, listingContext, "pt-PT");
                  const aiDetails = buildCardAiDetails(parsedForCard, listingContext);
                  return (
                    <Link
                      key={listing.id}
                      href={listingHref(listing.id)}
                      className="group w-full bg-transparent shadow-[0_18px_40px_-30px_rgba(15,23,42,0.2)]"
                    >
                      <article className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-[0_18px_42px_-30px_rgba(15,23,42,0.35)] transition group-hover:shadow-[0_22px_50px_-30px_rgba(15,23,42,0.45)]">
                        <div className="relative overflow-hidden">
                          <ListingThumbCarousel
                            images={listing.images}
                            title={listing.title}
                            className="h-58 w-full"
                            stretch
                            flat={false}
                            showArrowsOnHover
                          />
                          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
                            <span
                              className={cn(
                                "inline-flex rounded-md px-3 py-1 text-xs font-bold tracking-wide text-white shadow-sm",
                                isSale ? "bg-amber-500" : "bg-emerald-600"
                              )}
                            >
                              {isSale ? "À VENDA" : "ARRENDAMENTO"}
                            </span>
                            <span className="rounded-md bg-black/65 px-2 py-0.5 text-xs font-semibold text-white shadow-sm md:text-sm">
                              € {formatListingPrice(listing.price)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className={cn(
                              "absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm transition",
                              listing.isFavorited
                                ? "text-rose-500"
                                : "text-zinc-600 hover:text-rose-500"
                            )}
                            aria-label="Favoritar"
                            onClick={(event) => {
                              event.preventDefault();
                              if (!isAuthenticated) {
                                setShowLoginModal(true);
                                return;
                              }
                              handleFavorite(listing.id, listing.isFavorited);
                              setFavoritePulseId(listing.id);
                              setTimeout(() => {
                                setFavoritePulseId((current) =>
                                  current === listing.id ? null : current
                                );
                              }, 600);
                            }}
                          >
                            <span
                              className={cn(
                                "absolute inset-0 rounded-full",
                                favoritePulseId === listing.id
                                  ? "animate-ping bg-rose-400/40"
                                  : "opacity-0"
                              )}
                            />
                            <Heart
                              className={cn(
                                "h-4 w-4 transition",
                                favoritePulseId === listing.id && "scale-110",
                                listing.isFavorited ? "fill-rose-500" : "fill-transparent"
                              )}
                            />
                          </button>
                        </div>
                        <div className="space-y-3 rounded-b-3xl border-x border-b border-zinc-200 bg-white px-4 pb-4 pt-3 md:px-5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="line-clamp-2 text-sm font-semibold leading-tight text-zinc-900 md:text-base">
                                {listing.title}
                              </h3>
                            </div>
                          </div>

                          <div className="flex flex-nowrap items-center gap-x-5 overflow-x-auto border-b border-zinc-200 pb-2.5 text-zinc-700">
                            <span className="whitespace-nowrap text-[11px] text-zinc-600 md:text-xs">
                              {listing.location}
                            </span>
                            <span className="inline-flex items-center gap-2 text-xs md:text-xs">
                              <BedDouble className="h-3.5 w-3.5 text-zinc-500 md:h-4 md:w-4" />
                              <span>{roomsCount ?? "-"}</span>
                            </span>
                            <span className="inline-flex items-center gap-2 text-xs md:text-xs">
                              <Bath className="h-3.5 w-3.5 text-zinc-500 md:h-4 md:w-4" />
                              <span>{bathsCount ?? "-"}</span>
                            </span>
                            <span className="inline-flex items-center gap-2 text-xs md:text-xs">
                              <Car className="h-3.5 w-3.5 text-zinc-500 md:h-4 md:w-4" />
                              <span>
                                {Array.isArray(listing.features) &&
                                listing.features.some((feature) =>
                                  normalizeText(feature).includes("garagem")
                                )
                                  ? "1 vaga"
                                  : "sem vaga"}
                              </span>
                            </span>
                          </div>

                          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-700 hover:border-slate-300 hover:text-slate-900 cursor-pointer"
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                setAiExplainModal({
                                  listingId: listing.id,
                                  listingTitle: listing.title,
                                  summary: aiSummary,
                                  details: aiDetails,
                                  debugRules: buildCardRuleDebugRows(parsedForCard, listingContext),
                                });
                              }}
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span className="text-[10px]">Análise de compatibilidade (clique aqui)</span>
                            </button>
                            <p className="text-[11px] text-slate-600">
                              Resumo dos principais critérios alinhados com sua busca.
                            </p>
                            <div className="grid grid-cols-1 gap-3 text-[11px] leading-5 text-zinc-700 sm:grid-cols-2">
                              <div>
                                <p className="text-[11px] font-semibold text-emerald-700 md:text-xs">
                                  <span className="md:hidden">Requisitos</span>
                                  <span className="hidden md:inline">Requisitos cumpridos</span>
                                </p>
                                <ul className="space-y-1 pl-4">
                                  {(() => {
                                    const mustItems = aiDetails.metMust.length
                                      ? aiDetails.metMust
                                      : ["Sem requisitos obrigatórios identificados"];
                                    const visibleMustItems = mustItems.slice(0, 2);
                                    const extraMustCount = Math.max(0, mustItems.length - 2);
                                    return (
                                      <>
                                        {visibleMustItems.map((item) => (
                                          <li key={`${listing.id}-must-${item}`} className="list-disc">
                                            {item}
                                          </li>
                                        ))}
                                        {extraMustCount > 0 ? (
                                          <li
                                            key={`${listing.id}-must-extra`}
                                            className="list-none font-medium text-zinc-500"
                                          >
                                            +{extraMustCount} itens
                                          </li>
                                        ) : null}
                                      </>
                                    );
                                  })()}
                                </ul>
                              </div>
                              <div>
                                <p className="text-[11px] font-semibold text-sky-700 md:text-xs">
                                  <span className="md:hidden">Diferenciais</span>
                                  <span className="hidden md:inline">Diferenciais relevantes</span>
                                </p>
                                <ul className="space-y-1 pl-4">
                                  {(() => {
                                    const shouldItems = aiDetails.metShould.length
                                      ? aiDetails.metShould
                                      : ["Sem diferenciais adicionais identificados"];
                                    const visibleShouldItems = shouldItems.slice(0, 2);
                                    const extraShouldCount = Math.max(0, shouldItems.length - 2);
                                    return (
                                      <>
                                        {visibleShouldItems.map((item) => (
                                          <li key={`${listing.id}-should-${item}`} className="list-disc">
                                            {item}
                                          </li>
                                        ))}
                                        {extraShouldCount > 0 ? (
                                          <li
                                            key={`${listing.id}-should-extra`}
                                            className="list-none font-medium text-zinc-500"
                                          >
                                            +{extraShouldCount} itens
                                          </li>
                                        ) : null}
                                      </>
                                    );
                                  })()}
                                </ul>
                              </div>
                            </div>
                            {aiSummary.insight ? (
                              <p className="rounded-md border border-sky-100 bg-sky-50 px-2 py-1 text-[11px] text-sky-800">
                                {aiSummary.insight}
                              </p>
                            ) : null}
                            {aiSummary.warning ? (
                              <p className="rounded-md border border-amber-100 bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                                {aiSummary.warning}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {aiSummary.chips.slice(0, 5).map((chip) => (
                                <span
                                  key={`${listing.id}-chip-${chip}`}
                                  className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-semibold text-sky-700"
                                >
                                  {chip}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            {poiCategoryLinks.length ? (
                              <button
                                type="button"
                                className="inline-flex flex-wrap items-center gap-2 text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-slate-800 cursor-pointer"
                                onClick={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  setPoiModalListing(listing);
                                  setPoiModalCategory(null);
                                }}
                              >
                                <MapPin className="h-3 w-3 text-slate-500" />
                                <span>Locais alinhadas à sua busca</span>
                              </button>
                            ) : (
                              <span />
                            )}
                            <span className="inline-flex items-center rounded-full bg-green-700 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white">
                              {`${Math.max(0, Math.min(100, Math.round(listing.matchScore ?? 0)))}% compatível`}
                            </span>
                          </div>
                        </div>
                      </article>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
                {t("listings.noneVisible")}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px]">
                  <button
                    type="button"
                    className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 font-semibold text-emerald-700"
                    onClick={() => setMapBounds(null)}
                  >
                    Ver todos no mapa
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 font-semibold text-sky-700"
                    onClick={() => fetchListings(1, true)}
                  >
                    Recarregar lista
                  </button>
                </div>
              </div>
            )}
            {loading ? (
              <div className="pt-4 text-center text-xs text-zinc-500">
                A carregar mais resultados...
              </div>
            ) : null}
            {!loading && !hasMore ? (
              <div className="pt-4 text-center text-xs text-zinc-500">
                Fim dos resultados.
              </div>
            ) : null}
          </div>
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-4 z-20 mx-auto w-full max-w-6xl px-6 md:hidden">
        <div className="flex items-center justify-center">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white/80 px-5 py-2 text-xs font-semibold text-emerald-700 shadow-sm"
            onClick={() => {
              if (mobileTab === "map") {
                setMobileTab("list");
                return;
              }
              setMobileTab("map");
              setShowMap(true);
            }}
          >
            {mobileTab === "map" ? (
              <>
                <List className="h-4 w-4" />
                Abrir lista
              </>
            ) : (
              <>
                <MapIcon className="h-4 w-4" />
                {`Abrir mapa (${mapCountLabel})`}
              </>
            )}
          </button>
        </div>
      </div>
      {showMobileMenu ? (
        <div className="fixed inset-0 z-40 bg-black/40 p-4 md:hidden">
          <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-5 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                type="button"
                className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-600"
                onClick={() => setShowMobileMenu(false)}
              >
                Fechar
              </button>
            </div>
            <nav className="mt-4 flex flex-col gap-3 text-sm font-medium text-zinc-700">
              <a className="text-zinc-900" href="/imoveis">
                {t("nav.viewListings")}
              </a>
              <a className="hover:text-zinc-900" href="#">
                {t("nav.favorites")}
              </a>
              <a className="hover:text-zinc-900" href="#">
                {t("nav.alerts")}
              </a>
            </nav>
            {hardFilterChips.length ? (
              <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/40 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-800/70">
                  Com base no seu pedido
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {hardFilterChips.map((chip) => (
                    <span
                      key={`mobile-menu-${chip.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-800"
                    >
                      {chip.label}
                      <button
                        type="button"
                        className="text-sky-500 hover:text-sky-700"
                        aria-label={`Remover ${chip.label}`}
                        onClick={() => {
                          const next = removeHardFilterFromQuery(chip);
                          setSearchInput(next);
                          handleQuickSearch(next);
                        }}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            {suggestionActions.length ? (
              <div className="mt-3 rounded-2xl border border-zinc-200 bg-white px-3 py-2 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                  Sugestões para ampliar resultados
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {suggestionActions.map((suggestion) => (
                    <button
                      key={`mobile-menu-${suggestion.id}`}
                      type="button"
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-semibold text-zinc-700 hover:border-zinc-300 hover:text-zinc-900"
                      onClick={suggestion.onClick}
                    >
                      {suggestion.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="mt-5 flex items-center gap-3">
              <LanguageSwitcher />
              <UserStatus />
            </div>
          </div>
        </div>
      ) : null}
      {showSortSheet ? (
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 p-4 md:hidden">
          <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-900">Ordenar</p>
              <button
                type="button"
                className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-600"
                onClick={() => setShowSortSheet(false)}
              >
                Fechar
              </button>
            </div>
            <div className="mt-4 flex flex-col gap-2 text-sm">
              {(["relevance", "newest", "price_asc", "price_desc"] as const).map(
                (value) => (
                  <button
                    key={value}
                    type="button"
                    className={cn(
                      "flex items-center justify-between rounded-2xl border px-4 py-3 font-semibold",
                      sortBy === value
                        ? "border-sky-200 bg-sky-50 text-sky-700"
                        : "border-zinc-200 bg-white text-zinc-600"
                    )}
                    onClick={() => {
                      setSortBy(normalizeSort(value));
                      setShowSortSheet(false);
                    }}
                  >
                    <span>{sortLabels[value]}</span>
                    {sortBy === value ? <span>✓</span> : null}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      ) : null}
      {showLoginModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Faça login para favoritar imóveis
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Guarde seus favoritos e receba atualizações.
                </p>
              </div>
              <button
                type="button"
                className="rounded-full border border-zinc-200 px-3 py-1 text-xs text-zinc-600"
                onClick={() => setShowLoginModal(false)}
              >
                Fechar
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/login"
                className="rounded-full bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
              >
                Entrar
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-sky-200 px-4 py-2 text-xs font-semibold text-sky-700"
              >
                Criar conta
              </Link>
            </div>
          </div>
        </div>
      ) : null}
      {limboLearningEnabled &&
      needsFeedback &&
      (showFeedbackPrompt || genericPrompt) &&
      genericPrefs.length === 0 ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-8 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-1 rounded-full border border-slate-200 bg-slate-50 p-2 text-slate-600">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-zinc-900">
                    O que quer dizer com “bom lugar para morar”?
                  </p>
                  <p className="mt-1 text-sm text-zinc-500">
                    Selecione o que é mais importante para si.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-600"
                onClick={handleFeedbackSkip}
              >
                Fechar
              </button>
            </div>
            <div className="mt-6">
              <LimboFeedbackChips
                queryText={searchInput}
                intentOptions={intentOptions}
                suggestedIntents={suggestedIntents}
                onSubmit={handleFeedbackSubmit}
                onSkip={handleFeedbackSkip}
              />
            </div>
          </div>
        </div>
      ) : null}
      {aiExplainModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl rounded-3xl bg-white p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <Sparkles className="h-4 w-4 text-sky-600" />
                  <span>Análise de compatibilidade</span>
                </p>
                <p className="mt-1 text-sm text-zinc-500">{aiExplainModal.listingTitle}</p>
              </div>
              <button
                type="button"
                className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-600"
                onClick={() => setAiExplainModal(null)}
              >
                Fechar
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-800">
              {aiExplainModal.summary.headline}
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Requisitos cumpridos
                </p>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700">
                  {(aiExplainModal.details.metMust.length
                    ? aiExplainModal.details.metMust
                    : ["Sem requisitos obrigatórios identificados"]).map((item) => (
                    <li key={`modal-must-${item}`} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  Diferenciais relevantes
                </p>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700">
                  {(aiExplainModal.details.metShould.length
                    ? aiExplainModal.details.metShould
                    : ["Sem diferenciais adicionais identificados"]).map((item) => (
                    <li key={`modal-should-${item}`} className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
                  <Eye className="h-3.5 w-3.5" />
                  Pontos de atenção
                </p>
                <ul className="mt-2 space-y-1 text-xs text-zinc-700">
                  {(aiExplainModal.details.attention.length
                    ? aiExplainModal.details.attention
                    : ["Sem alerta relevante"]).map((item) => (
                    <li key={`modal-att-${item}`} className="flex items-start gap-2">
                      <Eye className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {aiExplainModal.details.avoidStatus.length ? (
              <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-700">
                  <MapPin className="h-3.5 w-3.5" />
                  Critérios de exclusão
                </p>
                <ul className="mt-2 space-y-1 text-sm text-zinc-700">
                  {aiExplainModal.details.avoidStatus.map((item) => (
                    <li key={`modal-avoid-${item}`} className="flex items-start gap-2">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                Regras técnicas (auditoria)
              </p>
              {aiExplainModal.debugRules.length ? (
                <div className="mt-2 space-y-1">
                  {aiExplainModal.debugRules.map((rule, index) => (
                    <p
                      key={`${aiExplainModal.listingId}-debug-rule-${index}-${rule.featureKey}`}
                      className="text-xs text-slate-700"
                    >
                      <span
                        className={cn(
                          "mr-1.5 inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold",
                          rule.type === "MUST"
                            ? "bg-emerald-100 text-emerald-700"
                            : rule.type === "AVOID"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-sky-100 text-sky-700"
                        )}
                      >
                        {rule.type}
                      </span>
                      {" "}
                      <span className="font-semibold">{rule.featureKey}</span>{" "}
                      <span>{rule.operator}</span> <span>{rule.expected}</span>{" "}
                      <span className="text-slate-500">(atual: {rule.actual})</span>{" "}
                      <span className={rule.passed ? "text-emerald-700" : "text-amber-700"}>
                        {rule.passed ? "ok" : "falhou"}
                      </span>
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">Sem regras avaliadas.</p>
              )}
            </div>
          </div>
        </div>
      ) : null}
      {poiModalListing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-5xl rounded-3xl bg-white p-8 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-lg font-semibold text-zinc-900">
                  {poiModalCategory
                    ? `${displayLabelByCategoryKey[poiModalCategory] ?? poiModalCategory}`
                    : "Locais próximos"}
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  {poiModalListing.title}
                </p>
              </div>
              <button
                type="button"
                className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-600"
                onClick={() => {
                  setPoiModalListing(null);
                  setPoiModalCategory(null);
                }}
              >
                Fechar
              </button>
            </div>
            <div className="mt-6 space-y-3 text-base text-zinc-700">
              {(() => {
                const all = poiModalListing.poiMatchesByCategory ?? {};
                const entries = poiModalCategory
                  ? [[poiModalCategory, all[poiModalCategory] ?? []]]
                  : Object.entries(all);
                const flat = entries.flatMap(([cat, items]) =>
                  (items ?? []).map((item) => ({ ...item, category: cat }))
                );
                const uniqueFlat = Array.from(
                  new Map(
                    flat.map((poi) => [
                      `${poi.category}:${poi.name}`.toLowerCase(),
                      poi,
                    ])
                  ).values()
                );
                const categories = Object.keys(all);
                if (!uniqueFlat.length) {
                  return (
                    <p className="text-xs text-zinc-500">
                      Sem POIs disponíveis para este imóvel.
                    </p>
                  );
                }
                const distanceBadgeClass = (distance: number | null | undefined) => {
                  if (!Number.isFinite(distance)) {
                    return "border-zinc-200 bg-white text-zinc-700";
                  }
                  if (distance <= 400) {
                    return "border-emerald-200 bg-emerald-50 text-emerald-700";
                  }
                  if (distance <= 900) {
                    return "border-sky-200 bg-sky-50 text-sky-700";
                  }
                  if (distance <= 2000) {
                    return "border-amber-200 bg-amber-50 text-amber-700";
                  }
                  return "border-rose-200 bg-rose-50 text-rose-700";
                };
                if (categories.length > 1) {
                  return (
                    <>
                      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 pb-3 text-sm font-semibold">
                        <button
                          type="button"
                          className={cn(
                            "flex items-center gap-2 rounded-full border px-3 py-1 text-xs",
                            poiModalCategory === null
                              ? "border-zinc-300 bg-zinc-900 text-white"
                              : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
                          )}
                          onClick={() => setPoiModalCategory(null)}
                        >
                          <MapPin className="h-4 w-4" />
                          Todas
                        </button>
                        {categories.map((category) => (
                          <button
                            key={`${poiModalListing.id}-${category}`}
                            type="button"
                            className={cn(
                              "flex items-center gap-2 rounded-full border px-3 py-1 text-xs",
                              poiModalCategory === category
                                ? "border-zinc-300 bg-zinc-900 text-white"
                                : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
                            )}
                            onClick={() => setPoiModalCategory(category)}
                          >
                            {poiCategoryIconMap[category] ?? (
                              <MapPin className="h-4 w-4" />
                            )}
                            {displayLabelByCategoryKey[category] ?? category}
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 space-y-2">
                        {uniqueFlat.slice(0, 20).map((poi) => (
                          <div
                            key={`${poiModalListing.id}-${poi.category}-${poi.name}`}
                            className="flex items-center justify-between rounded-2xl border border-zinc-100 bg-zinc-50 px-3 py-2"
                          >
                            <span className="text-base font-semibold text-zinc-900">
                              {poi.name}
                            </span>
                            <div className="text-right">
                              <span
                                className={cn(
                                  "rounded-full border px-3 py-1 text-sm font-semibold",
                                  distanceBadgeClass(poi.distance)
                                )}
                              >
                                {formatDistance(poi.distance) ?? "—"}
                              </span>
                              <p className="mt-1 text-[11px] text-zinc-500">
                                {[formatWalkTime(poi.distance), formatDriveTime(poi.distance)]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  );
                }
                return uniqueFlat.slice(0, 20).map((poi) => (
                  <div
                    key={`${poiModalListing.id}-${poi.category}-${poi.name}`}
                    className="flex items-center justify-between rounded-2xl border border-zinc-100 bg-zinc-50 px-3 py-2"
                  >
                    <span className="text-sm font-semibold text-zinc-900">
                      {poi.name}
                    </span>
                    <div className="text-right">
                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                          distanceBadgeClass(poi.distance)
                        )}
                      >
                        {formatDistance(poi.distance) ?? "—"}
                      </span>
                      <p className="mt-1 text-[10px] text-zinc-500">
                        {[formatWalkTime(poi.distance), formatDriveTime(poi.distance)]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      ) : null}
      {showParserModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowParserModal(false)}
        >
          <div
            className="w-full max-w-4xl rounded-3xl bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
              <div>
                <p className="text-lg font-semibold text-zinc-900">Parser JSON</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Intent, filtros e debug retornados pela busca.
                </p>
              </div>
              <button
                type="button"
                className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-600"
                onClick={() => setShowParserModal(false)}
              >
                Fechar
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto px-6 py-4">
              {Object.entries(parserPayload).map(([key, value]) => (
                <div key={key} className="mb-5 last:mb-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
                    {key}
                  </p>
                  <pre className="mt-2 whitespace-pre-wrap rounded-2xl border border-zinc-100 bg-zinc-50 px-4 py-3 text-xs text-zinc-700">
                    {value === undefined ? "undefined" : JSON.stringify(value, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
