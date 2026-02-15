"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Bath,
  BedDouble,
  Building2,
  Car,
  Camera,
  Check,
  Compass,
  GraduationCap,
  HeartPulse,
  MapPin,
  Ruler,
  ShoppingCart,
  Train,
  Video,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AdSlot } from "@/components/ads/AdSlot";
import { ListingsHeader } from "@/components/layout/ListingsHeader";
import { Button } from "@/components/ui/button";
import { FinancingCalculator } from "@/components/listings/FinancingCalculator";
import { ListingThumbCarousel } from "@/components/listings/ListingThumbCarousel";
import { ListingContactChat } from "@/components/listings/ListingContactChat";
import { MapboxMap } from "@/components/map/MapboxMap";
import type { ListingView } from "@/types/listings";
import { cn } from "@/lib/utils";
import type { SearchIntent } from "@/services/search/types";
import { explainListing } from "@/lib/search/explainListing";

type ListingDetailsClientProps = {
  listing: ListingView;
  missing?: boolean;
  searchQuery?: string;
  intent?: SearchIntent | null;
};

function parseEuroAmount(value: string) {
  return Number(value.replace(/[^\d]/g, "")) || 0;
}

function parseNumberWithSuffix(input: string) {
  const cleaned = input.replace(",", ".").toLowerCase();
  const value = Number(cleaned.replace(/[^\d.]/g, ""));
  if (Number.isNaN(value)) return null;
  if (cleaned.includes("m")) return Math.round(value * 1_000_000);
  if (cleaned.includes("k")) return Math.round(value * 1_000);
  return Math.round(value);
}

function parseArea(details: string) {
  const match = details.match(/(\d+)\s?m/);
  if (!match) return null;
  return Number(match[1]);
}

function parseRooms(details: string) {
  const match = details.match(/(\d+)\s?quartos?/i);
  return match ? Number(match[1]) : null;
}

function parseBaths(details: string) {
  const match = details.match(/(\d+)\s?wc/i);
  return match ? Number(match[1]) : null;
}

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const cityKeywords = [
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
    "residencial",
  ],
  nightlife: [
    "vida noturna",
    "vida nocturna",
    "noturno",
    "noturna",
    "badalado",
    "badalada",
    "agitado",
    "agitada",
    "movimento",
    "bares",
    "restaurantes",
    "festa",
  ],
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
  ],
  central: [
    "centro",
    "central",
    "centro da cidade",
    "baixa",
    "downtown",
    "historic",
    "histórico",
  ],
};

function includesAny(text: string, items: string[]) {
  return items.some((item) => text.includes(item));
}

const featureReasonMap: Array<{ keys: string[]; reason: string }> = [
  { keys: ["varanda", "terraço", "terraco"], reason: "Varanda/terraço para relaxar ou receber." },
  { keys: ["jardim", "zona verde"], reason: "Espaços verdes próximos e sensação de natureza." },
  { keys: ["vista mar", "mar"], reason: "Vista mar para um ambiente mais leve." },
  { keys: ["vista rio", "rio"], reason: "Vista rio e zona tranquila à beira‑rio." },
  { keys: ["vista serra", "serra"], reason: "Vista serra e ambiente mais calmo." },
  { keys: ["metro", "estacao", "estação"], reason: "Mobilidade fácil com transportes por perto." },
  { keys: ["centro", "central", "baixa"], reason: "Zona central com serviços e comércio." },
  { keys: ["garagem", "estacionamento", "box"], reason: "Garagem/estacionamento incluído." },
  { keys: ["ar condicionado", "a/c", "ac"], reason: "Conforto térmico com ar condicionado." },
  { keys: ["aquecimento", "lareira", "piso radiante"], reason: "Boa climatização para todas as estações." },
  { keys: ["cozinha equipada"], reason: "Cozinha equipada pronta para uso imediato." },
  { keys: ["mobilado", "mobiliado"], reason: "Imóvel mobilado, pronto a entrar." },
];

function getRecentMonthLabels(count: number) {
  const labels: string[] = [];
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const now = new Date();
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    labels.push(months[date.getMonth()]);
  }
  return labels;
}

function generatePriceHistory(basePrice: number, seed: string, count = 8) {
  const labels = getRecentMonthLabels(count);
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  }
  let current = basePrice;
  return labels.map((label, index) => {
    const drift =
      (Math.sin(hash + index * 1.7) + Math.cos(hash * 0.5 + index)) * 0.015;
    current = Math.max(0, Math.round(current * (1 + drift)));
    return { label, value: current };
  });
}

function formatHistoryLabel(dateValue: string) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-PT", { month: "short" });
}

const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];
const timeSlots = ["09:00", "11:00", "14:00", "16:00", "18:00", "19:30"];
const defaultAvailability = {
  start: "09:00",
  end: "19:00",
  duration: 60,
};
const toMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
};
const toDateKey = (value: Date) =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(
    value.getDate()
  ).padStart(2, "0")}`;
const timeKey = (value: Date) =>
  `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
const listingBadgeGroups = [
  {
    title: "Tipologia / Estrutura",
    items: [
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
    ],
  },
  {
    title: "Exterior / Lazer",
    items: [
      "Varanda",
      "Terraco",
      "Jardim",
      "Logradouro",
      "Piscina",
      "Piscina privada",
      "Piscina comum",
      "Churrasqueira",
      "Zona de lazer",
      "Vista desafogada",
      "Vista panoramica",
      "Vista mar",
      "Vista rio",
      "Vista cidade",
      "Vista serra",
      "Vista jardim",
    ],
  },
  {
    title: "Conforto / Climatizacao",
    items: [
      "Ar condicionado",
      "Aquecimento central",
      "Aquecimento eletrico",
      "Aquecimento a gas",
      "Recuperador de calor",
      "Lareira",
      "Piso radiante",
      "Ventilacao natural",
      "Janelas duplas",
      "Caixilharia termica",
      "Isolamento termico",
      "Isolamento acustico",
    ],
  },
  {
    title: "Cozinha",
    items: [
      "Cozinha equipada",
      "Cozinha parcialmente equipada",
      "Cozinha independente",
      "Cozinha open space",
      "Placa",
      "Forno",
      "Exaustor",
      "Micro-ondas",
      "Maquina de lavar loica",
      "Maquina de lavar roupa",
      "Frigorifico",
      "Despensa",
    ],
  },
  {
    title: "Mobilado",
    items: [
      "Mobilado",
      "Semi-mobilado",
      "Nao mobilado",
      "Roupeiros embutidos",
      "Closet",
    ],
  },
  {
    title: "Estacionamento / Arrumos",
    items: [
      "Garagem",
      "Garagem box",
      "Lugar de garagem",
      "Estacionamento exterior",
      "Estacionamento coberto",
      "Arrumos",
      "Arrecadacao",
      "Cave",
      "Anexo",
    ],
  },
  {
    title: "Predio / Condominio",
    items: [
      "Predio com elevador",
      "Predio sem elevador",
      "Condominio fechado",
      "Portaria",
      "Videovigilancia",
      "Seguranca 24h",
      "Jardim comum",
      "Piscina comum",
      "Sala de condominio",
      "Ginasio",
      "Parque infantil",
      "Acessos controlados",
    ],
  },
  {
    title: "Estado do imovel",
    items: [
      "Novo",
      "Em construcao",
      "Como novo",
      "Bom estado",
      "Renovado",
      "Totalmente remodelado",
      "A necessitar obras",
      "Projeto aprovado",
      "Pronto a habitar",
    ],
  },
  {
    title: "Localizacao / Proximidades",
    items: [
      "Perto do metro",
      "Perto do comboio",
      "Perto de paragens de autocarro",
      "Bons acessos",
      "Acesso rapido a autoestrada",
      "Perto de escolas",
      "Perto de universidades",
      "Perto de hospitais",
      "Perto de supermercados",
      "Perto de comercio",
      "Perto de servicos",
      "Zona tranquila",
      "Zona central",
      "Zona residencial",
      "Centro historico",
    ],
  },
  {
    title: "Eficiencia energetica / Sustentabilidade",
    items: [
      "Certificado energetico A+",
      "Certificado energetico A",
      "Certificado energetico B",
      "Certificado energetico C",
      "Paineis solares",
      "Energia solar termica",
      "Bomba de calor",
      "Pre-instalacao de paineis solares",
      "Eficiencia energetica elevada",
    ],
  },
  {
    title: "Acessibilidade",
    items: [
      "Acesso para mobilidade reduzida",
      "Casa de banho adaptada",
      "Elevador adaptado",
      "Rampas de acesso",
    ],
  },
  {
    title: "Arrendamento",
    items: [
      "Aceita animais",
      "Nao aceita animais",
      "Aceita fumadores",
      "Nao aceita fumadores",
      "Despesas incluidas",
      "Despesas nao incluidas",
      "Contrato minimo",
      "Disponivel imediatamente",
      "Arrendamento de longa duracao",
      "Arrendamento temporario",
      "Ideal para estudantes",
    ],
  },
  {
    title: "Seguranca",
    items: [
      "Porta blindada",
      "Alarme",
      "Video porteiro",
      "Estores eletricos",
      "Vidros duplos de seguranca",
      "Sistema contra incendios",
    ],
  },
  {
    title: "Extras",
    items: [
      "Boa exposicao solar",
      "Exposicao solar nascente/poente",
      "Pe-direito alto",
      "Tetos falsos",
      "Iluminacao embutida",
      "Domotica",
      "Fibra otica",
      "Internet incluida",
      "TV por cabo",
    ],
  },
];

function formatDateInput(date: Date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function buildLocalDateTime(date: string, time: string) {
  if (!date || !time) return null;
  const value = new Date(`${date}T${time}:00`);
  return Number.isNaN(value.getTime()) ? null : value;
}

function getPoiIcon(type: string) {
  const normalized = type.toLowerCase();
  if (
    normalized.includes("escola") ||
    normalized.includes("universidade") ||
    normalized.includes("creche")
  ) {
    return GraduationCap;
  }
  if (normalized.includes("hospital")) return HeartPulse;
  if (normalized.includes("mercado") || normalized.includes("supermercado")) {
    return ShoppingCart;
  }
  if (normalized.includes("estacao") || normalized.includes("metro")) {
    return Train;
  }
  return MapPin;
}

function formatFee(value: string | null | undefined, suffix: string) {
  if (!value) return "\u20ac-";
  const trimmed = value.trim();
  if (trimmed.includes("/")) return trimmed;
  if (trimmed.includes("\u20ac")) return `${trimmed} ${suffix}`;
  return `\u20ac ${trimmed} ${suffix}`;
}

export function ListingDetailsClient({
  listing,
  missing = false,
  searchQuery,
  intent,
}: ListingDetailsClientProps) {
  const safeListing = listing;
  const viewTrackedRef = useRef(false);
  const availability = safeListing.availability ?? defaultAvailability;
  const priceValue = parseEuroAmount(safeListing.price);
  const areaValue = parseArea(safeListing.details);
  const roomsValue = parseRooms(safeListing.details);
  const bathsValue = parseBaths(safeListing.details);
  const pricePerM2 = areaValue ? Math.round(priceValue / areaValue) : null;
  const condoDisplay = formatFee(safeListing.condoFee, "/ mês");
  const imiDisplay = formatFee(safeListing.imi, "/ ano");
  const hasGarage = safeListing.tags.some((tag) =>
    tag.toLowerCase().includes("garagem")
  );
  const explanation = useMemo(() => {
    if (!intent) return null;
    return explainListing({
      intent,
      listing: {
        id: safeListing.id,
        title: safeListing.title,
        location: safeListing.location,
        address: safeListing.address,
        price: safeListing.price,
        offerType: safeListing.offerType ?? null,
        propertyType: safeListing.propertyType ?? null,
        details: safeListing.details,
        features: safeListing.features,
        tags: safeListing.tags,
      },
      signals: safeListing.signals ?? null,
      poi: safeListing.poiSummary ?? null,
      poiMatches: safeListing.poiMatches ?? undefined,
    });
  }, [intent, safeListing]);
  const chipMeta =
    explanation?.debug?.chipsMeta ??
    explanation?.chips?.map((label) => ({ label, type: "hard" as const })) ??
    [];
  const visibleChips = chipMeta.slice(0, 4);
  const extraChipCount = chipMeta.length > 4 ? chipMeta.length - 4 : 0;
  const extraChipLabels = chipMeta.slice(4).map((chip) => chip.label);
  const chipClassForType = (
    type: "hard" | "preference" | "signal" | "semantic"
  ) => {
    if (type === "hard") return "border-sky-200 bg-sky-50 text-sky-700";
    if (type === "preference") return "border-emerald-200 bg-emerald-50 text-emerald-700";
    if (type === "signal") return "border-violet-200 bg-violet-50 text-violet-700";
    return "border-amber-200 bg-amber-50 text-amber-700";
  };
  const matchReasons = useMemo(() => {
    const query = (searchQuery ?? "").toLowerCase();
    const normalizedQuery = normalizeText(query);
    const text = [
      safeListing.title,
      safeListing.description,
      safeListing.location,
      safeListing.tags.join(" "),
      safeListing.features.join(" "),
      safeListing.aiEmbeddingText ?? "",
    ]
      .join(" ")
      .toLowerCase();
    const normalizedText = normalizeText(text);

    const reasons: string[] = [];
    const city = cityKeywords.find((name) => query.includes(name));
    if (city && safeListing.location.toLowerCase().includes(city)) {
      reasons.push(`Localização em ${city[0].toUpperCase()}${city.slice(1)}.`);
    }

    if (includesAny(query, ambienceKeywords.nature) && includesAny(text, ambienceKeywords.nature)) {
      reasons.push("Contacto com natureza e zonas verdes como pediu.");
    }
    if (
      includesAny(query, ambienceKeywords.central) &&
      includesAny(text, ambienceKeywords.central)
    ) {
      reasons.push("Próximo do centro da cidade e serviços.");
    }
    if (
      includesAny(query, ambienceKeywords.nightlife) &&
      includesAny(text, ambienceKeywords.nightlife)
    ) {
      reasons.push("Perto de zonas de restauração e vida noturna.");
    }
    if (
      includesAny(query, ambienceKeywords.quiet) &&
      includesAny(text, ambienceKeywords.quiet)
    ) {
      reasons.push("Zona tranquila e silenciosa, alinhada ao seu pedido.");
    }

    const roomsMatch = query.match(/\bt\s?(\d)\+?\b/) ?? query.match(/(\d+)\s?quartos?/);
    const requestedRooms = roomsMatch ? Number(roomsMatch[1]) : null;
    if (requestedRooms && roomsValue && requestedRooms === roomsValue) {
      reasons.push(`Tipologia T${roomsValue} como pediu.`);
    }

    const maxPriceMatch = query.match(
      /(até|ate|max|no maximo|no máximo)\s+([\d.,]+\s?[km]?)/i
    );
    const maxPrice = maxPriceMatch ? parseNumberWithSuffix(maxPriceMatch[2]) : null;
    if (maxPrice && priceValue && priceValue <= maxPrice) {
      reasons.push("Dentro do orçamento máximo informado.");
    }

    const featureReasons = featureReasonMap
      .filter((item) => includesAny(text, item.keys))
      .map((item) => item.reason);

    const aiRules: Array<{ patterns: RegExp[]; reason: string }> = [
      {
        patterns: [/luz natural/i, /luminos[ao]/i, /ensolarad[ao]/i],
        reason: "Boa luz natural como pediu.",
      },
      {
        patterns: [/vista mar/i, /vista para o mar/i],
        reason: "Vista para o mar como pediu.",
      },
      {
        patterns: [/vista rio/i, /vista para o rio/i],
        reason: "Vista para o rio como pediu.",
      },
      {
        patterns: [/varanda/i, /terra[çc]o/i, /sacada/i],
        reason: "Varanda conforme solicitado.",
      },
      {
        patterns: [/jardim/i, /logradouro/i],
        reason: "Zona exterior/jardim conforme pediu.",
      },
      {
        patterns: [/cozinha equipada/i, /cozinha moderna/i],
        reason: "Cozinha equipada/atualizada como pediu.",
      },
      {
        patterns: [/estilo moderno/i, /moderno/i],
        reason: "Estilo moderno alinhado ao seu pedido.",
      },
    ];
    const aiReasons = aiRules
      .filter(
        (rule) =>
          rule.patterns.some((pattern) => pattern.test(normalizedQuery)) &&
          rule.patterns.some((pattern) => pattern.test(normalizedText))
      )
      .map((rule) => rule.reason);

    const embeddingReasons = (safeListing.aiEmbeddingText ?? "")
      .split(/[.\n;|]+/)
      .map((item) => item.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    const toReasonKey = (value: string) =>
      normalizeText(value)
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

    const merged = [
      ...reasons,
      ...featureReasons,
      ...aiReasons,
      ...embeddingReasons,
    ];
    const seen = new Set<string>();
    const unique = merged.filter((value) => {
      const key = toReasonKey(value);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return unique.slice(0, 5);
  }, [
    priceValue,
    roomsValue,
    safeListing.aiEmbeddingText,
    safeListing.description,
    safeListing.features,
    safeListing.location,
    safeListing.tags,
    safeListing.title,
    searchQuery,
  ]);
  const history = useMemo(() => {
    if (safeListing.priceHistory && safeListing.priceHistory.length) {
      return safeListing.priceHistory.map((entry) => ({
        label: formatHistoryLabel(entry.createdAt),
        value: entry.price,
      }));
    }
    return generatePriceHistory(priceValue, safeListing.id);
  }, [priceValue, safeListing.id, safeListing.priceHistory]);
  const historyValues = history.map((point) => point.value);
  const historyMin = Math.min(...historyValues);
  const historyMax = Math.max(...historyValues);
  const latestHistory = history[history.length - 1];
  const previousHistory = history[history.length - 2] ?? latestHistory;
  const diffValue = latestHistory.value - previousHistory.value;
  const diffPct = previousHistory.value
    ? (diffValue / previousHistory.value) * 100
    : 0;
  const diffLabel = `${diffValue >= 0 ? "+" : ""}${diffPct.toFixed(1)}%`;
  const galleryImages =
    safeListing.images && safeListing.images.length
      ? safeListing.images
      : ["/images/listings/listing-01.svg"];
  const [lng, lat] = safeListing.coordinates;
  const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const [mediaTab, setMediaTab] = useState<"images" | "video" | "tour">(
    "images"
  );
  const tour360Url = "/tour-360.html";
  const videoUrl = "https://www.w3schools.com/html/mov_bbb.mp4";
  const [isDesktop, setIsDesktop] = useState(false);
  const [showMobileMap, setShowMobileMap] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isFeaturesOpen, setIsFeaturesOpen] = useState(false);
  const [similarListings, setSimilarListings] = useState<ListingView[]>([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [scheduleName, setScheduleName] = useState("");
  const [scheduleEmail, setScheduleEmail] = useState("");
  const [scheduleDate, setScheduleDate] = useState(() =>
    formatDateInput(new Date())
  );

  const [scheduleTime, setScheduleTime] = useState(timeSlots[0]);
  const [confirmedVisits, setConfirmedVisits] = useState<string[]>([]);
  const selectedBadgeGroups = useMemo(() => {
    const selected = new Set([
      ...(safeListing.tags ?? []),
      ...(safeListing.features ?? []),
    ]);
    return listingBadgeGroups
      .map((group) => ({
        title: group.title,
        items: group.items.filter((item) => selected.has(item)),
      }))
      .filter((group) => group.items.length > 0);
  }, [safeListing.features, safeListing.tags]);
  const previewBadgeGroups = selectedBadgeGroups.slice(0, 6);
  const hasMoreBadges = selectedBadgeGroups.length > previewBadgeGroups.length;
  const [insuranceName, setInsuranceName] = useState("");
  const [insuranceEmail, setInsuranceEmail] = useState("");
  const [insurancePhone, setInsurancePhone] = useState("");
  const [insuranceContract, setInsuranceContract] = useState("longa");
  const [insuranceMoveIn, setInsuranceMoveIn] = useState(() =>
    formatDateInput(new Date())
  );
  const [insuranceSent, setInsuranceSent] = useState(false);
  const [insuranceConsent, setInsuranceConsent] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);
  const [visitStatus, setVisitStatus] = useState<string | null>(null);
  const [visitNotice, setVisitNotice] = useState<string | null>(null);
  const [visitScheduledAt, setVisitScheduledAt] = useState<string | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [profileEmail, setProfileEmail] = useState<string | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [pois, setPois] = useState<
    Array<{ name: string; type: string; distance: number; lat: number; lng: number }>
  >([]);
  const [poisLoading, setPoisLoading] = useState(false);
  const [poisError, setPoisError] = useState(false);
  const [priceAlertEnabled, setPriceAlertEnabled] = useState(false);
  const [priceAlertValue, setPriceAlertValue] = useState(priceValue);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const [priceAlertSaved, setPriceAlertSaved] = useState(false);
  const [priceAlertError, setPriceAlertError] = useState<string | null>(null);
  const [priceAlertLoading, setPriceAlertLoading] = useState(false);
  const shortDescription = useMemo(() => {
    const text = safeListing.description?.trim() ?? "";
    if (!text) return "Sem descricao adicional.";
    return text.length > 220 ? `${text.slice(0, 220)}...` : text;
  }, [safeListing.description]);
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const showNameField = !profileName;
  const showEmailField = !profileEmail;
  const dayOptions = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 12 }, (_, index) => {
      const date = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + index
      );
      const dayLabel = String(date.getDate()).padStart(2, "0");
      const monthLabel = String(date.getMonth() + 1).padStart(2, "0");
      return {
        value: formatDateInput(date),
        label: `${weekDays[date.getDay()]} ${dayLabel}/${monthLabel}`,
      };
    });
  }, []);

  useEffect(() => {
    if (session?.user?.name && !profileName) {
      setProfileName(session.user.name);
    }
    if (session?.user?.email && !profileEmail) {
      setProfileEmail(session.user.email);
    }
    if (session?.user?.name && !scheduleName) {
      setScheduleName(session.user.name);
    }
    if (session?.user?.email && !scheduleEmail) {
      setScheduleEmail(session.user.email);
    }
  }, [
    profileEmail,
    profileName,
    scheduleEmail,
    scheduleName,
    session?.user?.email,
    session?.user?.name,
  ]);

  useEffect(() => {
    if (viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    fetch(`/api/listings/${safeListing.id}/view`, { method: "POST" }).catch(
      () => {}
    );
  }, [safeListing.id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const loadAlert = async () => {
      try {
        const response = await fetch(
          `/api/price-alerts?listingId=${safeListing.id}`
        );
        if (!response.ok) return;
        const payload = (await response.json()) as {
          alert?: { targetPrice: number; active: boolean } | null;
        };
        if (!active || !payload.alert) return;
        setPriceAlertEnabled(payload.alert.active);
        setPriceAlertValue(payload.alert.targetPrice);
      } catch {
        // ignore
      }
    };
    loadAlert();
    return () => {
      active = false;
    };
  }, [isAuthenticated, safeListing.id]);

  const isSlotBlocked = (slot: string) => {
    const slotMinutes = toMinutes(slot);
    const startMinutes = toMinutes(availability.start);
    const endMinutes = toMinutes(availability.end);
    if (slotMinutes < startMinutes || slotMinutes + availability.duration > endMinutes) {
      return true;
    }
    if (!scheduleDate) return false;
    const scheduledDate = new Date(`${scheduleDate}T${slot}:00`);
    if (Number.isNaN(scheduledDate.getTime())) return false;
    const key = toDateKey(scheduledDate);
    return confirmedVisits.some((visitAt) => {
      const date = new Date(visitAt);
      if (Number.isNaN(date.getTime())) return false;
      return toDateKey(date) === key && timeKey(date) === slot;
    });
  };
  const availableSlots = useMemo(
    () => timeSlots.filter((slot) => !isSlotBlocked(slot)),
    [availability.start, availability.end, availability.duration, confirmedVisits, scheduleDate]
  );

  useEffect(() => {
    if (!availableSlots.length) return;
    if (!availableSlots.includes(scheduleTime)) {
      setScheduleTime(availableSlots[0]);
    }
  }, [availableSlots, scheduleTime]);

  useEffect(() => {
    let active = true;
    const loadConfirmed = async () => {
      try {
        const response = await fetch(
          `/api/listings/${safeListing.id}/visits?status=CONFIRMED`
        );
        if (!response.ok) return;
        const data = (await response.json()) as {
          visits?: Array<{ scheduledAt: string }>;
        };
        if (!active) return;
        setConfirmedVisits(
          Array.isArray(data.visits)
            ? data.visits.map((visit) => visit.scheduledAt)
            : []
        );
      } catch {
        if (active) setConfirmedVisits([]);
      }
    };
    loadConfirmed();
    return () => {
      active = false;
    };
  }, [safeListing.id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const loadVisits = async () => {
      const response = await fetch("/api/visits");
      if (!response.ok) return;
      const data = (await response.json()) as {
        visits?: Array<{
          id: string;
          status: string;
          scheduledAt: string;
          listing: { id: string };
        }>;
      };
      if (!active) return;
      const listingVisits = (data.visits ?? []).filter(
        (visit) => visit.listing.id === safeListing.id
      );
      if (!listingVisits.length) {
        setVisitStatus(null);
        setVisitScheduledAt(null);
        return;
      }
      const latest = listingVisits.sort(
        (a, b) =>
          new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
      )[0];
      if (latest.status === "CANCELLED") {
        setVisitStatus(null);
        setVisitScheduledAt(null);
        setVisitNotice(
          "A sua última visita foi cancelada. Pode agendar novamente."
        );
        return;
      }
      setVisitStatus(latest.status);
      setVisitScheduledAt(latest.scheduledAt);
      setVisitNotice(null);
    };
    loadVisits();
    return () => {
      active = false;
    };
  }, [isAuthenticated, safeListing.id]);

  useEffect(() => {
    let active = true;
    const loadSimilar = async () => {
      const city = safeListing.location.split(",")[0]?.trim();
      if (!city) return;
      setSimilarLoading(true);
      try {
        const response = await fetch(
          `/api/listings?city=${encodeURIComponent(city)}&limit=8`
        );
        if (!response.ok) return;
        const data = (await response.json()) as { listings?: ListingView[] };
        if (!active) return;
        const filtered = (data.listings ?? []).filter(
          (item) => item.id !== safeListing.id
        );
        setSimilarListings(filtered.slice(0, 4));
      } catch {
        // ignore
      } finally {
        if (active) setSimilarLoading(false);
      }
    };
    loadSimilar();
    return () => {
      active = false;
    };
  }, [safeListing.id, safeListing.location]);


  useEffect(() => {
    let active = true;
    const loadPois = async () => {
      setPoisLoading(true);
      setPoisError(false);
      try {
        const response = await fetch(`/api/pois?lat=${lat}&lng=${lng}`);
        if (!response.ok) throw new Error("poi fetch failed");
        const data = (await response.json()) as {
          pois: Array<{ name: string; type: string; distance: number; lat: number; lng: number }>;
        };
        if (active) setPois(data.pois ?? []);
      } catch {
        if (active) setPoisError(true);
      } finally {
        if (active) setPoisLoading(false);
      }
    };
    loadPois();
    return () => {
      active = false;
    };
  }, [lat, lng]);

  useEffect(() => {
    if (!isGalleryOpen) {
      document.body.style.overflow = "";
      return;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isGalleryOpen]);

  const handleScheduleReset = () => {
    setIsScheduleOpen(false);
    setScheduleName(profileName ?? "");
    setScheduleEmail(profileEmail ?? "");
    setScheduleDate(formatDateInput(new Date()));
    setScheduleTime(availableSlots[0] ?? timeSlots[0]);
    setScheduleError(null);
    setScheduleSuccess(false);
  };

  const handleScheduleSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setScheduleError(null);
    setScheduleSuccess(false);
    if (!isAuthenticated) {
      setScheduleError("Precisa entrar para agendar.");
      return;
    }
    const effectiveName = profileName ?? scheduleName;
    const effectiveEmail = profileEmail ?? scheduleEmail;
    if (!effectiveName || !effectiveEmail || !scheduleDate || !scheduleTime) {
      setScheduleError("Preencha todos os campos.");
      return;
    }
    if (!effectiveEmail.includes("@")) {
      setScheduleError("Email inválido.");
      return;
    }
    if (isSlotBlocked(scheduleTime)) {
      setScheduleError("Horário indisponível para este anúncio.");
      return;
    }
    const scheduledAt = buildLocalDateTime(scheduleDate, scheduleTime);
    if (!scheduledAt) {
      setScheduleError("Data ou horário inválido.");
      return;
    }

    if (!profileName || !profileEmail) {
      const profileResponse = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: effectiveName,
          email: effectiveEmail,
        }),
      });
      if (!profileResponse.ok) {
        const data = (await profileResponse.json().catch(() => ({}))) as {
          error?: string;
        };
        setScheduleError(data.error ?? "Não foi possível atualizar o perfil.");
        return;
      }
      setProfileName(effectiveName);
      setProfileEmail(effectiveEmail);
    }

    const response = await fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: safeListing.id,
        scheduledAt: scheduledAt.toISOString(),
        notes: `${effectiveName} - ${effectiveEmail}`,
      }),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (response.status === 401) {
        setScheduleError("Precisa entrar para agendar.");
        return;
      }
      setScheduleError(data.error ?? "Não foi possível agendar a visita.");
      return;
    }

    const data = (await response.json()) as {
      visit?: { status?: string; scheduledAt?: string };
    };
    const status = data.visit?.status ?? "REQUESTED";
    if (status === "REQUESTED" || status === "CONFIRMED") {
      setVisitStatus(status);
      setVisitScheduledAt(data.visit?.scheduledAt ?? null);
    }
    setScheduleSuccess(true);
    setTimeout(() => {
      setIsScheduleOpen(false);
    }, 900);
  };

  const handleSavePriceAlert = async () => {
    if (!isAuthenticated) {
      setPriceAlertError("Entre na sua conta para guardar o alerta.");
      return;
    }
    if (!priceAlertValue || Number.isNaN(Number(priceAlertValue))) {
      setPriceAlertError("Informe um preço válido.");
      return;
    }
    setPriceAlertLoading(true);
    setPriceAlertError(null);
    try {
      const response = await fetch("/api/price-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: safeListing.id,
          targetPrice: Number(priceAlertValue),
          active: priceAlertEnabled,
        }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(payload.error ?? "Erro ao guardar alerta.");
      }
      setPriceAlertSaved(true);
      setTimeout(() => setPriceAlertSaved(false), 2000);
    } catch (error) {
      setPriceAlertError(
        error instanceof Error ? error.message : "Erro ao guardar alerta."
      );
    } finally {
      setPriceAlertLoading(false);
    }
  };

  const getPoiMarkerColor = (type: string) => {
    const key = type.trim().toLowerCase();
    if (key.includes("creche")) return "#F59E0B";
    if (key.includes("escola") || key.includes("universidade")) return "#6366F1";
    if (key.includes("metro")) return "#2563EB";
    if (key.includes("comboio") || key.includes("estacao")) return "#0EA5E9";
    if (key.includes("hospital") || key.includes("clinica")) return "#EF4444";
    if (key.includes("farmacia")) return "#10B981";
    if (key.includes("supermercado") || key.includes("mercado")) return "#14B8A6";
    if (key.includes("parque") || key.includes("jardim")) return "#22C55E";
    if (key.includes("autocarro")) return "#F97316";
    return "#64748B";
  };

  const poiMarkers = useMemo(
    () =>
      pois.map((poi, index) => ({
        id: `poi-${poi.name}-${poi.type}-${poi.lat}-${poi.lng}-${index}`,
        coordinates: [poi.lng, poi.lat] as [number, number],
        label: poi.type,
        title: poi.name,
        color: getPoiMarkerColor(poi.type),
      })),
    [pois]
  );

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-zinc-900">
      <ListingsHeader />

      <main className="page-ambient mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-8 pb-20 md:px-6 md:pb-10">
        {false ? <AdSlot size="banner" label="Publicidade discreta" /> : null}
        {missing ? (
          <div className="surface-card p-4 text-sm text-zinc-600">
            Imóvel não encontrado. Exibindo o primeiro anúncio disponível.
          </div>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr] min-w-0">
          <div className="surface-card animate-float-in p-4">
            <div className="mb-4">
              <div className="mb-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-sky-100 bg-white px-2 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
                <button
                  type="button"
                  className={`rounded-full px-4 py-2 text-[11px] transition ${
                    mediaTab === "images"
                      ? "bg-sky-600 text-white shadow-sm"
                      : "bg-white text-zinc-600 hover:bg-sky-50 hover:text-sky-900"
                  }`}
                  onClick={() => setMediaTab("images")}
                >
                  <span className="flex items-center gap-2">
                    <Camera className="h-3.5 w-3.5" />
                    Fotos
                  </span>
                </button>
                <button
                  type="button"
                  className={`rounded-full px-4 py-2 text-[11px] transition ${
                    mediaTab === "video"
                      ? "bg-sky-600 text-white shadow-sm"
                      : "bg-white text-zinc-600 hover:bg-sky-50 hover:text-sky-900"
                  }`}
                  onClick={() => setMediaTab("video")}
                >
                  <span className="flex items-center gap-2">
                    <Video className="h-3.5 w-3.5" />
                    Video
                  </span>
                </button>
                <button
                  type="button"
                  className={`rounded-full px-4 py-2 text-[11px] transition ${
                    mediaTab === "tour"
                      ? "bg-sky-600 text-white shadow-sm"
                      : "bg-white text-zinc-600 hover:bg-sky-50 hover:text-sky-900"
                  }`}
                  onClick={() => setMediaTab("tour")}
                >
                  <span className="flex items-center gap-2">
                    <Compass className="h-3.5 w-3.5" />
                    Tour 360
                  </span>
                </button>
              </div>
              <div className="space-y-4">
                {mediaTab === "images" ? (
                  <div className="relative">
                    <div className="md:hidden">
                      <div className="relative overflow-hidden rounded-2xl border border-sky-100 bg-white">
                        <img
                          src={galleryImages[0]}
                          alt={safeListing.title}
                          className="h-[220px] w-full object-cover"
                          onClick={() => {
                            setGalleryIndex(0);
                            setIsGalleryOpen(true);
                          }}
                          role="button"
                        />
                        <button
                          type="button"
                          className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm"
                          onClick={() => {
                            setGalleryIndex(0);
                            setIsGalleryOpen(true);
                          }}
                        >
                          Ver galeria
                        </button>
                      </div>
                    </div>
                    <div className="hidden gap-3 md:grid md:grid-cols-[1.6fr_1fr]">
                      <div className="relative overflow-hidden rounded-2xl border border-sky-100 bg-white">
                        <img
                          src={galleryImages[0]}
                          alt={safeListing.title}
                          className="h-full max-h-[420px] w-full object-cover"
                          onClick={() => {
                            setGalleryIndex(0);
                            setIsGalleryOpen(true);
                          }}
                          role="button"
                        />
                      </div>
                      <div className="grid gap-3 md:grid-rows-2">
                        {galleryImages.slice(1, 3).map((image, index) => (
                          <div
                            key={`mosaic-${image}-${index}`}
                            className="relative overflow-hidden rounded-2xl border border-sky-100 bg-white"
                          >
                            <img
                              src={image}
                              alt={`${safeListing.title} ${index + 2}`}
                              className="h-full w-full object-cover md:max-h-[200px]"
                              onClick={() => {
                                setGalleryIndex(index + 1);
                                setIsGalleryOpen(true);
                              }}
                              role="button"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    {safeListing.offerType ? (
                      <span className="absolute left-4 top-4 rounded-md bg-sky-600/90 px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                        {safeListing.offerType}
                      </span>
                    ) : null}
                  </div>
                ) : mediaTab === "video" ? (
                  <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white">
                    <video
                      className="h-full w-full"
                      controls
                      poster={safeListing.images[0]}
                    >
                      <source src={videoUrl} type="video/mp4" />
                    </video>
                  </div>
                ) : null}
                {mediaTab === "tour" ? (
                  <div className="rounded-2xl border border-sky-100 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-zinc-900">
                        Tour virtual 360
                      </h4>
                      <span className="text-xs text-zinc-500">
                        Arraste para explorar
                      </span>
                    </div>
                    <div className="mt-3 overflow-hidden rounded-2xl border border-sky-100">
                      <iframe
                        title="Tour virtual 360"
                        src={tour360Url}
                        className="h-[360px] w-full"
                        allow="fullscreen"
                        loading="lazy"
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-4 min-w-0">
                <div>
                  <span className="hidden rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800 md:inline-flex">
                    Imóvel em destaque
                  </span>
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-2 text-xs font-semibold md:flex-wrap md:pb-0">
                    {roomsValue ? (
                      <span className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-sky-800">
                        <BedDouble className="h-3.5 w-3.5 text-sky-600" />
                        {roomsValue} Quartos
                      </span>
                    ) : null}
                    {bathsValue ? (
                      <span className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-sky-800">
                        <Bath className="h-3.5 w-3.5 text-sky-600" />
                        {bathsValue} WC
                      </span>
                    ) : null}
                    {areaValue ? (
                      <span className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-sky-800">
                        <Ruler className="h-3.5 w-3.5 text-sky-600" />
                        {areaValue} m?
                      </span>
                    ) : null}
                    {safeListing.floor !== null && safeListing.floor !== undefined ? (
                      <span className="hidden items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-sky-800 md:inline-flex">
                        <Building2 className="h-3.5 w-3.5 text-sky-600" />
                        {safeListing.floor}? andar
                      </span>
                    ) : null}
                    {hasGarage ? (
                      <span className="hidden items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-1 text-sky-800 md:inline-flex">
                        <Car className="h-3.5 w-3.5 text-sky-600" />
                        Garagem
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-2 text-lg font-semibold md:text-2xl">
                    {safeListing.title}
                  </h2>
                  <p className="text-xs text-zinc-500 break-words md:text-sm">
                    {safeListing.location}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <p className="text-lg font-semibold text-sky-700 md:text-xl">
                    {safeListing.price}
                  </p>
                  {pricePerM2 ? (
                    <p className="text-xs text-zinc-500">€ {pricePerM2} / m²</p>
                  ) : null}
                </div>
              </div>
            </div>
            <details
              open={isDesktop ? true : undefined}
              className="mt-3 rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm text-zinc-600"
            >
              <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 md:hidden">
                Descrição
              </summary>
              <p className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400 md:block">
                Descrição
              </p>
              <p className="mt-2">{shortDescription}</p>
            </details>
            <details
              open={isDesktop ? true : undefined}
              className="mt-3 rounded-2xl border border-sky-100 bg-sky-50/60 p-4"
            >
              <summary className="cursor-pointer text-sm font-semibold text-sky-900 md:hidden">
                Por que combina consigo
              </summary>
              <h3 className="hidden text-base font-semibold text-sky-900 md:block">
                Por que combina consigo:
              </h3>
              {visibleChips.length ? (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {visibleChips.map((chip) => (
                    <span
                      key={`${safeListing.id}-${chip.label}`}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold shadow-[0_6px_16px_-14px_rgba(15,23,42,0.4)]",
                        chipClassForType(chip.type)
                      )}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                      {chip.label}
                    </span>
                  ))}
                  {extraChipCount ? (
                    <span
                      className="group/extra-chips relative inline-flex"
                      aria-label={`Outros motivos: ${extraChipLabels.join(", ")}`}
                      tabIndex={0}
                    >
                      <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-zinc-500">
                        +{extraChipCount}
                      </span>
                      <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-[260px] -translate-x-1/2 rounded-md bg-zinc-900 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/extra-chips:opacity-100 group-focus-within/extra-chips:opacity-100">
                        Outros motivos: {extraChipLabels.join(", ")}
                      </span>
                    </span>
                  ) : null}
                </div>
              ) : null}
              {explanation?.reasons?.length ? (
                <ul className="mt-3 space-y-2 text-sm text-sky-900/80">
                  {explanation.reasons.map((reason) => (
                    <li key={reason} className="flex items-start gap-2">
                      <span className="mt-1 flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-sky-900/70">
                  Faça uma busca para ver os motivos detalhados.
                </p>
              )}
            </details>
          </div>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <div className="surface-card animate-float-in animate-delay-1 p-4 md:hidden">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {safeListing.agent.image ? (
                    <img
                      src={safeListing.agent.image}
                      alt={safeListing.agent.name}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800">
                      {safeListing.agent.name
                        .split(" ")
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold">{safeListing.agent.name}</p>
                    <p className="text-xs text-zinc-500">{safeListing.agent.phone}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="text-xs font-semibold text-sky-700"
                  onClick={() => setShowAgentModal(true)}
                >
                  Ver mais
                </button>
              </div>
            </div>
            <div className="surface-card hidden animate-float-in animate-delay-1 p-4 md:block">
              <div className="flex items-center gap-4">
                {safeListing.agent.image ? (
                  <img
                    src={safeListing.agent.image}
                    alt={safeListing.agent.name}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-lg font-semibold text-sky-800">
                    {safeListing.agent.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold">{safeListing.agent.name}</p>
                  <p className="text-xs text-zinc-500">Intermediário credenciado</p>
                  {safeListing.organization ? (
                    <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                      {safeListing.organization.logoUrl ? (
                        <img
                          src={safeListing.organization.logoUrl}
                          alt={safeListing.organization.name}
                          className="h-5 w-5 rounded-full object-cover"
                        />
                      ) : null}
                      <span>Imobiliária: {safeListing.organization.name}</span>
                    </div>
                  ) : null}
                  {safeListing.organization ? (
                    <p className="text-xs text-zinc-500">
                      Agente atribuído: {safeListing.agent.name}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <div className="rounded-2xl border border-sky-100 bg-white px-4 py-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">{"\u00dAltima varia\u00e7\u00e3o"}</p>
                  <div className="mt-2 flex items-center gap-2">
                    {safeListing.organization?.logoUrl ? (
                      <img
                        src={safeListing.organization.logoUrl}
                        alt={safeListing.organization.name}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-800">
                        {safeListing.organization?.name
                          ?.split(" ")
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("") ?? "PI"}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-zinc-800">
                        {safeListing.organization?.name ?? "Corretor independente"}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {safeListing.organization
                          ? "Equipe imobiliária"
                          : "Atendimento direto pelo corretor"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="surface-card hidden animate-float-in animate-delay-2 overflow-hidden md:block">
              <div className="flex items-center justify-between bg-sky-600 px-4 py-2 text-xs font-semibold text-white">
                <span>Chat IA</span>
                <span className="text-xs">online</span>
              </div>
              <div className="p-3">
                <div className="flex items-center gap-3 text-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800">
                    {safeListing.agent.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div>
                    <p className="font-semibold">{safeListing.agent.name}</p>
                    <p className="text-xs text-zinc-500">{safeListing.agent.phone}</p>
                  </div>
                </div>
                <div className="mt-3 rounded-2xl border border-sky-100 bg-white p-3">
                  {!isAuthenticated ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-900">
                      <p className="font-semibold">
                        Faça login para conversar com o corretor.
                      </p>
                      <p className="mt-1 text-amber-800">
                        Precisa estar autenticado para iniciar o chat.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button asChild className="rounded-full text-xs">
                          <Link href="/login">Entrar</Link>
                        </Button>
                        <Button asChild variant="outline" className="rounded-full text-xs">
                          <Link href="/login">Criar conta</Link>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <ListingContactChat
                      title={safeListing.title}
                      listingId={safeListing.id}
                      advertiserId={safeListing.advertiserId}
                      variant="compact"
                    />
                  )}
                </div>
              </div>
            </div>
            <div
              className="surface-card hidden animate-float-in animate-delay-3 p-4 md:block"
              id="schedule-visit"
            >
              {!isAuthenticated ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-900">
                  <p className="font-semibold">
                    Faça login para agendar visita.
                  </p>
                  <p className="mt-1 text-amber-800">
                    Precisa estar autenticado para agendar.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild className="rounded-full text-xs">
                      <Link href="/login">Entrar</Link>
                    </Button>
                    <Button asChild variant="outline" className="rounded-full text-xs">
                      <Link href="/login">Criar conta</Link>
                    </Button>
                  </div>
                </div>
              ) : visitStatus ? (
                <div className="rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm text-zinc-700">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
                      Visita
                    </p>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                      {visitStatus === "CONFIRMED"
                        ? "Confirmada"
                        : visitStatus === "REQUESTED"
                          ? "Pendente"
                          : visitStatus}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-zinc-900">
                    {visitStatus === "CONFIRMED"
                      ? "Visita confirmada"
                      : "Visita solicitada"}
                  </p>
                  {visitScheduledAt ? (
                    <p className="mt-1 text-xs text-zinc-600">
                      {new Date(visitScheduledAt).toLocaleString("pt-PT", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  ) : null}
                  {visitStatus === "REQUESTED" ? (
                    <p className="mt-1 text-xs text-zinc-500">
                      Aguardando aprovação do anunciante.
                    </p>
                  ) : null}
                </div>
              ) : (
                <Button
                  className="w-full rounded-full"
                  onClick={() => {
                    setScheduleSuccess(false);
                    setScheduleError(null);
                    setIsScheduleOpen(true);
                  }}
                >
                  Agendar visita
                </Button>
              )}
            </div>
          </aside>
        </section>

        <section
          id="localizacao"
          className="scroll-mt-24 grid gap-6 lg:grid-cols-[1fr_1fr] min-w-0"
        >
          <details
            open={isDesktop ? true : undefined}
            className="surface-card animate-float-in animate-delay-2 p-6"
          >
            <summary className="cursor-pointer text-base font-semibold md:hidden">
              Localizacao
            </summary>
            <h3 className="hidden text-lg font-semibold md:block">Localizacao</h3>
            <div className="mt-3 flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <MapPin className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-semibold text-zinc-900 break-words">
                  {safeListing.location}
                </p>
                <p className="mt-1 text-sm font-medium text-zinc-600 break-words">
                  {safeListing.address}
                </p>
              </div>
            </div>
            <div className="mt-4">
              {isDesktop || showMobileMap ? (
                <MapboxMap
                  className="h-60 rounded-2xl md:h-150"
                  center={safeListing.coordinates}
                  zoom={15}
                  markerColor="#DC2626"
                  markers={poiMarkers}
                />
              ) : (
                <div className="flex h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-sky-100 bg-sky-50 text-center text-sm text-sky-900">
                  <MapPin className="h-6 w-6" />
                  <p className="font-semibold">Mapa compacto</p>
                  <button
                    type="button"
                    className="rounded-full bg-sky-600 px-4 py-2 text-xs font-semibold text-white"
                    onClick={() => setShowMobileMap(true)}
                  >
                    Abrir mapa
                  </button>
                </div>
              )}
            </div>
            <Button className="mt-4 w-full rounded-full" asChild>
              <a href={googleMapsUrl} target="_blank" rel="noreferrer">
                Abrir no Google Maps
              </a>
            </Button>
            <Button className="mt-2 w-full rounded-full" variant="outline" asChild>
              <a href={directionsUrl} target="_blank" rel="noreferrer">
                Calcular rota
              </a>
            </Button>
          </details>
          <details
            open={isDesktop ? true : undefined}
            className="surface-card animate-float-in animate-delay-2 p-6"
          >
            <summary className="cursor-pointer text-base font-semibold md:hidden">
              Pontos de interesse
            </summary>
            <h3 className="hidden text-lg font-semibold md:block">Pontos de interesse</h3>
            {poisLoading ? (
              <p className="mt-4 text-sm text-zinc-500">
                A carregar pontos de interesse...
              </p>
            ) : null}
            {poisError ? (
              <p className="mt-4 text-sm text-zinc-500">
                Nao foi possivel carregar os pontos.
              </p>
            ) : null}
            {!poisLoading && !poisError ? (
              <ul className="mt-4 flex flex-col gap-3 text-sm text-zinc-600">
                {pois.map((poi) => {
                  const PoiIcon = getPoiIcon(poi.type);
                  return (
                    <li
                      key={`${poi.name}-${poi.distance}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-white px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                          <PoiIcon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-zinc-900">
                            {poi.name}
                          </p>
                          <p className="text-xs font-medium text-sky-700">
                            {poi.type}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-zinc-800">
                        {Math.round(poi.distance * 1000)} m
                      </span>
                    </li>
                  );
                })}
                {!pois.length ? (
                  <li className="text-sm text-zinc-500">
                    Nenhum ponto encontrado na area.
                  </li>
                ) : null}
              </ul>
            ) : null}
          </details>
        </section>

        <details
          id="detalhes"
          open={isDesktop ? true : undefined}
          className="scroll-mt-24 min-w-0"
        >
          <summary className="cursor-pointer text-base font-semibold md:hidden">
            Detalhes do imóvel
          </summary>
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            {safeListing.offerType === "Arrendamento" ? (
              <div className="surface-card animate-float-in animate-delay-2 p-6">
                <h3 className="text-lg font-semibold">
                  Possibilidade de garantia de arrendamento (sem fiador)
                </h3>
                <p className="mt-2 text-sm text-zinc-600">
                  Envie os dados para lead de seguro.
                </p>
                <form
                  className="mt-4 flex flex-col gap-3 text-sm"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setInsuranceSent(true);
                  }}
                >
                  <label className="flex flex-col gap-2">
                    Nome
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      value={insuranceName}
                      onChange={(event) => {
                        setInsuranceName(event.target.value);
                        setInsuranceSent(false);
                      }}
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Email
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      value={insuranceEmail}
                      onChange={(event) => {
                        setInsuranceEmail(event.target.value);
                        setInsuranceSent(false);
                      }}
                      type="email"
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Telefone
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      value={insurancePhone}
                      onChange={(event) => {
                        setInsurancePhone(event.target.value);
                        setInsuranceSent(false);
                      }}
                      inputMode="tel"
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Renda mensal
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      value={safeListing.price}
                      readOnly
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Tipo de contrato
                    <select
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      value={insuranceContract}
                      onChange={(event) => {
                        setInsuranceContract(event.target.value);
                        setInsuranceSent(false);
                      }}
                    >
                      <option value="longa">Longa duração</option>
                      <option value="temporario">Temporário</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-2">
                    Data prevista de entrada
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      value={insuranceMoveIn}
                      onChange={(event) => {
                        setInsuranceMoveIn(event.target.value);
                        setInsuranceSent(false);
                      }}
                      type="date"
                      required
                    />
                  </label>
                  <label className="mt-1 flex items-start gap-2 text-xs text-zinc-500">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-zinc-300"
                      checked={insuranceConsent}
                      onChange={(event) => setInsuranceConsent(event.target.checked)}
                      required
                    />
                    <span>
                      Autorizo o tratamento dos meus dados para análise de seguro
                      e contato relacionado a esta proposta.
                    </span>
                  </label>
                  <Button className="mt-2 w-full rounded-full" type="submit">
                    Enviar para seguradora
                  </Button>
                  {insuranceSent ? (
                    <p className="text-xs text-sky-600">
                      Pedido enviado. Vamos retornar em breve.
                    </p>
                  ) : null}
                </form>
              </div>
            ) : (
              <FinancingCalculator price={priceValue} />
            )}
            <div className="surface-card animate-float-in animate-delay-2 p-6">
              <h3 className="text-lg font-semibold">Features e tags</h3>
              <p className="mt-2 text-sm text-zinc-600">
                Destaques do imovel e informacoes complementares.
              </p>
              <div className="mt-5 space-y-6">
                {previewBadgeGroups.length ? (
                  previewBadgeGroups.map((group) => (
                    <div key={group.title}>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
                        {group.title}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <span
                            key={`${group.title}-${item}`}
                            className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-zinc-500">
                    Nenhuma feature ou tag selecionada.
                  </p>
                )}
                {hasMoreBadges ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full rounded-full"
                    onClick={() => setIsFeaturesOpen(true)}
                  >
                    Ver mais
                  </Button>
                ) : null}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
                    Custos do condominio e IMI
                  </p>
                  <div className="mt-3 grid gap-3 text-sm text-zinc-600">
                    <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">{"\u00dAltima varia\u00e7\u00e3o"}</p>
                        <p className="text-sm font-semibold text-zinc-900">
                          {condoDisplay}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">{"\u00dAltima varia\u00e7\u00e3o"}</p>
                        <p className="text-sm font-semibold text-zinc-900">
                          {imiDisplay}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </details>
        <section
          id="custos"
          className="scroll-mt-24 grid gap-6 lg:grid-cols-[1fr_1fr] min-w-0"
        >
          <div className="surface-card animate-float-in animate-delay-2 p-6">
            <h3 className="text-lg font-semibold">Histórico de preço</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Evolução estimada nos últimos meses.
            </p>
            <div className="mt-4 rounded-2xl border border-sky-100 bg-white p-4">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={history}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#e7f5ef" strokeDasharray="4 4" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      width={72}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                      domain={[historyMin, historyMax]}
                      tickFormatter={(value) =>
                        Number(value).toLocaleString("pt-PT", {
                          style: "currency",
                          currency: "EUR",
                          maximumFractionDigits: 0,
                        })
                      }
                    />
                    <Tooltip
                      formatter={(value) =>
                        Number(value).toLocaleString("pt-PT", {
                          style: "currency",
                          currency: "EUR",
                          maximumFractionDigits: 0,
                        })
                      }
                      labelStyle={{ color: "#64748b", fontSize: 12 }}
                      contentStyle={{
                        borderRadius: "12px",
                        borderColor: "#d1fae5",
                        boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#059669"
                      strokeWidth={3}
                      dot={{ r: 3, strokeWidth: 2, fill: "#fff" }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">{"\u00dAltima varia\u00e7\u00e3o"}</p>
                <p
                  className={`text-lg font-semibold ${
                    diffValue >= 0 ? "text-sky-600" : "text-rose-600"
                  }`}
                >
                  {diffLabel}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">{"\u00dAltima varia\u00e7\u00e3o"}</p>
                <p className="text-lg font-semibold text-zinc-900">
                  {latestHistory.value.toLocaleString("pt-PT", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  })}
                </p>
              </div>
            </div>
          </div>
          <div className="surface-card animate-float-in animate-delay-2 p-6">
            <h3 className="text-lg font-semibold">Alertas de variação</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Receba aviso quando o preço atingir o valor definido.
            </p>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-white px-4 py-3">
                <span className="flex items-center gap-3">
                  <input
                    className="h-4 w-4 accent-sky-600"
                    type="checkbox"
                    checked={priceAlertEnabled}
                    onChange={(event) => {
                      setPriceAlertEnabled(event.target.checked);
                      setPriceAlertSaved(false);
                    }}
                  />
                  Ativar alerta de preço
                </span>
              </label>
              <label className="flex flex-col gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-3">
                <span className="text-xs text-zinc-500">Preço alvo</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500">€</span>
                  <input
                    className="h-9 w-full rounded-full border border-sky-100 px-3 text-sm"
                    type="number"
                    min={1}
                    value={priceAlertValue}
                    onChange={(event) => {
                      setPriceAlertValue(Number(event.target.value));
                      setPriceAlertSaved(false);
                    }}
                  />
                </div>
                <span className="text-[11px] text-zinc-400">
                  Atual: {priceValue.toLocaleString("pt-PT", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  })}
                </span>
              </label>
            </div>
            <Button
              className="mt-4 w-full rounded-full"
              onClick={handleSavePriceAlert}
              disabled={priceAlertLoading}
            >
              {priceAlertLoading ? "Salvando..." : "Guardar alerta"}
            </Button>
            {priceAlertError ? (
              <p className="mt-3 text-xs text-rose-600">{priceAlertError}</p>
            ) : null}
            {priceAlertSaved ? (
              <p className="mt-3 text-xs text-sky-600">
                Alerta guardado para este imóvel.
              </p>
            ) : null}
          </div>
        </section>

        <section
          id="semelhantes"
          className="scroll-mt-24 surface-card animate-float-in animate-delay-2 p-6"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold">Anúncios semelhantes</h3>
              <p className="text-sm text-zinc-600">
                Imóveis parecidos na mesma zona.
              </p>
            </div>
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/imoveis">Ver todos</Link>
            </Button>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {similarLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={`similar-skeleton-${index}`}
                  className="animate-pulse space-y-3"
                >
                  <div className="h-36 w-full rounded-2xl bg-zinc-200/70" />
                  <div className="h-3 w-24 rounded-full bg-zinc-200/70" />
                  <div className="h-4 w-full rounded-full bg-zinc-200/70" />
                </div>
              ))
            ) : similarListings.length ? (
              similarListings.map((listing) => (
                <Link
                  key={listing.id}
                  href={`/imoveis/${listing.id}`}
                  className="group overflow-hidden rounded-2xl border border-sky-100 bg-white transition hover:-translate-y-1"
                >
                  <div className="relative">
                    <ListingThumbCarousel
                      images={listing.images}
                      title={listing.title}
                      className="h-36 w-full"
                      stretch
                      flat={false}
                    />
                    {listing.offerType ? (
                      <span className="absolute left-3 top-3 rounded-md bg-sky-600/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                        {listing.offerType}
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-1 px-3 py-3 text-sm">
                    <p className="text-xs text-zinc-500">{listing.location}</p>
                    <p className="font-semibold text-zinc-900 line-clamp-2">
                      {listing.title}
                    </p>
                    <p className="text-sm font-semibold text-sky-700">
                      {listing.price}
                    </p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="col-span-full rounded-2xl border border-dashed border-sky-100 bg-white px-4 py-6 text-center text-sm text-zinc-500">
                Nenhum anúncio semelhante encontrado.
              </div>
            )}
          </div>
        </section>

        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto w-full max-w-6xl px-6 md:hidden">
          <div className="surface-card flex items-center justify-between gap-3 bg-white/80 px-4 py-3 backdrop-blur">
            {!isAuthenticated ? (
              <div className="flex w-full flex-col gap-2">
                <p className="text-xs text-zinc-600">
                  Entre ou crie conta para usar o chat e agendar visitas.
                </p>
                <div className="flex gap-2">
                  <Button asChild className="flex-1 rounded-full">
                    <Link href="/login">Entrar</Link>
                  </Button>
                  <Button asChild variant="outline" className="flex-1 rounded-full">
                    <Link href="/login">Criar conta</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Button
                  className="flex-1 rounded-full"
                  onClick={() => {
                    setScheduleSuccess(false);
                    setScheduleError(null);
                    setIsScheduleOpen(true);
                  }}
                >
                  Agendar visita
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 rounded-full"
                  onClick={() => setIsChatOpen(true)}
                >
                  Chat
                </Button>
              </>
            )}
          </div>
        </div>
        {showAgentModal ? (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 px-6 md:hidden">
            <button
              type="button"
              className="absolute inset-0"
              onClick={() => setShowAgentModal(false)}
              aria-label="Fechar"
            />
            <div className="surface-card animate-modal-in relative z-10 w-full max-w-md p-6">
              <h3 className="text-lg font-semibold">Corretor</h3>
              <div className="mt-4 flex items-center gap-4">
                {safeListing.agent.image ? (
                  <img
                    src={safeListing.agent.image}
                    alt={safeListing.agent.name}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-lg font-semibold text-sky-800">
                    {safeListing.agent.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold">{safeListing.agent.name}</p>
                  <p className="text-xs text-zinc-500">Intermediário credenciado</p>
                  <p className="text-xs text-zinc-500">{safeListing.agent.phone}</p>
                </div>
              </div>
              {safeListing.organization ? (
                <div className="mt-4 rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    Imobiliária
                  </p>
                  <p className="mt-2 font-semibold text-zinc-800">
                    {safeListing.organization.name}
                  </p>
                </div>
              ) : null}
              <Button
                className="mt-5 w-full rounded-full"
                onClick={() => setShowAgentModal(false)}
              >
                Fechar
              </Button>
            </div>
          </div>
        ) : null}
        {isScheduleOpen ? (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 px-6">
            <button
              type="button"
              className="absolute inset-0"
              onClick={handleScheduleReset}
              aria-label="Fechar"
            />
            <div className="surface-card animate-modal-in relative z-10 w-full max-w-md p-6">
              <h3 className="text-lg font-semibold">Agendar visita</h3>
              <p className="mt-2 text-sm text-zinc-600">
                Preencha os dados para confirmar o agendamento.
              </p>
              <form
                className="mt-4 flex flex-col gap-3 text-sm"
                onSubmit={handleScheduleSubmit}
              >
                {!isAuthenticated ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Para agendar, entre na sua conta.
                  </div>
                ) : null}
                {showNameField ? (
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                    placeholder="Nome"
                    type="text"
                    disabled={!isAuthenticated}
                    value={scheduleName}
                    onChange={(event) => {
                      setScheduleName(event.target.value);
                      setScheduleError(null);
                      setScheduleSuccess(false);
                    }}
                  />
                ) : null}
                {showEmailField ? (
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                    placeholder="Email"
                    type="email"
                    disabled={!isAuthenticated}
                    value={scheduleEmail}
                    onChange={(event) => {
                      setScheduleEmail(event.target.value);
                      setScheduleError(null);
                      setScheduleSuccess(false);
                    }}
                  />
                ) : null}
                <div className="rounded-2xl border border-sky-100 bg-white p-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">{"\u00dAltima varia\u00e7\u00e3o"}</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {dayOptions.map((day) => (
                      <button
                        key={day.value}
                        type="button"
                        disabled={!isAuthenticated}
                        className={`rounded-xl border px-2 py-2 text-xs font-medium ${
                          scheduleDate === day.value
                            ? "border-sky-500 bg-sky-500 text-white"
                            : "border-sky-100 bg-white text-zinc-600"
                        }`}
                        onClick={() => {
                          setScheduleDate(day.value);
                          setScheduleError(null);
                          setScheduleSuccess(false);
                        }}
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-sky-100 bg-white p-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">{"\u00dAltima varia\u00e7\u00e3o"}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {timeSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        disabled={!isAuthenticated || isSlotBlocked(slot)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${
                          scheduleTime === slot
                            ? "border-sky-500 bg-sky-500 text-white"
                            : "border-sky-100 bg-white text-zinc-600"
                        } ${isSlotBlocked(slot) ? "cursor-not-allowed opacity-50" : ""}`}
                        onClick={() => {
                          if (isSlotBlocked(slot)) {
                            setScheduleError("Horário indisponível para este anúncio.");
                            return;
                          }
                          setScheduleTime(slot);
                          setScheduleError(null);
                          setScheduleSuccess(false);
                        }}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-500">
                    Disponível: {availability.start}–{availability.end} •{" "}
                    {availability.duration} min
                  </p>
                </div>
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  placeholder="Data preferida"
                  type="date"
                  disabled={!isAuthenticated}
                  value={scheduleDate}
                  onChange={(event) => {
                    setScheduleDate(event.target.value);
                    setScheduleError(null);
                    setScheduleSuccess(false);
                  }}
                />
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  placeholder="Horario"
                  type="time"
                  disabled={!isAuthenticated}
                  readOnly
                  value={scheduleTime}
                />
                {scheduleError ? (
                  <p className="text-xs text-red-600">{scheduleError}</p>
                ) : null}
                {scheduleSuccess ? (
                  <p className="text-xs text-sky-700">
                    Pedido enviado. Em breve entraremos em contato.
                  </p>
                ) : null}
                <div className="mt-2 flex gap-3">
                  {!isAuthenticated ? (
                    <Button asChild className="flex-1 rounded-full">
                      <Link href="/login">Entrar</Link>
                    </Button>
                  ) : (
                    <Button type="submit" className="flex-1 rounded-full">
                      Confirmar
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 rounded-full"
                    onClick={handleScheduleReset}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
        {isFeaturesOpen ? (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-6">
            <button
              type="button"
              className="absolute inset-0"
              onClick={() => setIsFeaturesOpen(false)}
              aria-label="Fechar"
            />
            <div className="surface-card animate-modal-in relative z-10 w-full max-w-5xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-sky-100 px-6 py-4">
                <div>
                  <h3 className="text-lg font-semibold">Todas as features e tags</h3>
                  <p className="text-sm text-zinc-500">
                    Veja todos os destaques categorizados do imovel.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="rounded-full px-4"
                  onClick={() => setIsFeaturesOpen(false)}
                >
                  Fechar
                </Button>
              </div>
              <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
                {selectedBadgeGroups.length ? (
                  <div className="grid gap-6 md:grid-cols-2">
                    {selectedBadgeGroups.map((group) => (
                      <div key={`modal-${group.title}`}>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
                          {group.title}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {group.items.map((item) => (
                            <span
                              key={`modal-${group.title}-${item}`}
                              className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-500">
                    Nenhuma feature ou tag selecionada.
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : null}
        {isGalleryOpen ? (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-6 py-10">
            <button
              type="button"
              className="absolute inset-0"
              onClick={() => setIsGalleryOpen(false)}
              aria-label="Fechar"
            />
            <div className="relative z-10 w-full max-w-5xl">
              <button
                type="button"
                className="absolute -right-2 -top-2 z-10 rounded-full bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-sm"
                onClick={() => setIsGalleryOpen(false)}
                aria-label="Fechar"
              >
                Fechar
              </button>
              <div className="relative h-[70vh] w-full overflow-hidden rounded-3xl bg-zinc-900">
                <img
                  src={galleryImages[galleryIndex]}
                  alt={safeListing.title}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-white">
                <button
                  type="button"
                  className="rounded-full border border-white/40 px-4 py-2 text-sm"
                  onClick={() =>
                    setGalleryIndex(
                      (galleryIndex - 1 + galleryImages.length) %
                        galleryImages.length
                    )
                  }
                >
                  Anterior
                </button>
                <span className="text-sm">
                  {galleryIndex + 1} / {galleryImages.length}
                </span>
                <button
                  type="button"
                  className="rounded-full border border-white/40 px-4 py-2 text-sm"
                  onClick={() =>
                    setGalleryIndex((galleryIndex + 1) % galleryImages.length)
                  }
                >
                  Seguinte
                </button>
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                {galleryImages.map((image, index) => (
                  <button
                    key={`gallery-thumb-${image}-${index}`}
                    type="button"
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border ${
                      index === galleryIndex
                        ? "border-sky-400"
                        : "border-white/30"
                    }`}
                    onClick={() => setGalleryIndex(index)}
                  >
                    <img
                      src={image}
                      alt={`${safeListing.title} ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
        {isChatOpen ? (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 px-6 md:hidden">
            <button
              type="button"
              className="absolute inset-0"
              onClick={() => setIsChatOpen(false)}
              aria-label="Fechar"
            />
            <div className="surface-card animate-modal-in relative z-10 w-full max-w-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Chat</h3>
                  <p className="text-xs text-zinc-500">
                    {safeListing.agent.name} · online
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="rounded-full px-4"
                  onClick={() => setIsChatOpen(false)}
                >
                  Fechar
                </Button>
              </div>
              <div className="mt-4">
                <ListingContactChat
                  title={safeListing.title}
                  listingId={safeListing.id}
                  advertiserId={safeListing.advertiserId}
                  hideHeader
                  mobileModal
                />
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
