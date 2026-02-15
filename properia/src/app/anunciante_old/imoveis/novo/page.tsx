"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, CirclePlus, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";
import Script from "next/script";

const steps = [
  "Imagens",
  "Localização",
  "Informações básicas",
  "Detalhes",
  "Tags e características",
];

const LeafletMapClient = dynamic(
  () => import("@/components/map/LeafletMapClient").then((mod) => mod.LeafletMapClient),
  { ssr: false }
);

const initialImages: string[] = [];

const listingBadges = [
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

const propertyTypes = [
  "Apartamento",
  "Estúdio",
  "Moradia",
  "Moradia isolada",
  "Moradia geminada",
  "Moradia em banda",
  "Andar de moradia",
  "Duplex",
  "Triplex",
  "Penthouse",
  "Loft",
  "Quinta",
  "Terreno",
  "Prédio",
  "Loja",
  "Armazém",
  "Escritório",
  "Garagem",
  "Quarto",
  "Outro",
];

type Toast = {
  message: string;
  type: "success" | "error";
};

const formatNumberInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("pt-PT");
};

const formatPhoneInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("351")) {
    const rest = digits.slice(3, 12);
    const parts = [rest.slice(0, 3), rest.slice(3, 6), rest.slice(6, 9)].filter(
      Boolean
    );
    return `+351 ${parts.join(" ")}`.trim();
  }
  const parts = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)].filter(
    Boolean
  );
  return parts.join(" ");
};

const formatPricePreview = (value: string) => {
  if (!value) return "EUR 0";
  const numeric = Number(value.replace(/\D/g, ""));
  if (Number.isNaN(numeric)) return "EUR 0";
  return `EUR ${numeric.toLocaleString("pt-PT")}`;
};

const formatImageName = (value: string) => {
  const clean = value.split("?")[0] ?? value;
  const parts = clean.split("/");
  const last = parts[parts.length - 1];
  return decodeURIComponent(last || value);
};

const haversineDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) => {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const radius = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return radius * c;
};

const normalizeEmbeddingItem = (value: string) =>
  value.replace(/\s+/g, " ").replace(/[.]+/g, ".").trim();

const categoryLabels: Record<string, string> = {
  school: "Escola",
  university: "Universidade",
  kindergarten: "Creche",
  hospital: "Hospital",
  clinic: "Clínica",
  pharmacy: "Farmácia",
  supermarket: "Supermercado",
  marketplace: "Mercado",
  cafe: "Café",
  restaurant: "Restaurante",
  bar: "Bar",
  pub: "Pub",
  bus_station: "Autocarro",
  subway_entrance: "Metro",
  station: "Estação",
  park: "Parque",
  playground: "Parque infantil",
  parking: "Estacionamento",
  bank: "Banco",
  post_office: "Correios",
  police: "Polícia",
  fire_station: "Bombeiros",
  convenience: "Loja de conveniência",
  bakery: "Padaria",
};

export default function AdvertiserNewListingPage() {
  const [stepIndex, setStepIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [council, setCouncil] = useState("");
  const [district, setDistrict] = useState("");
  const [price, setPrice] = useState("");
  const [rooms, setRooms] = useState("2");
  const [baths, setBaths] = useState("1");
  const [area, setArea] = useState("80");
  const [offerType, setOfferType] = useState("Arrendamento");
  const [propertyType, setPropertyType] = useState("");
  const [yearBuilt, setYearBuilt] = useState("");
  const [condoFee, setCondoFee] = useState("");
  const [imi, setImi] = useState("");
  const [energy, setEnergy] = useState("B");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [features, setFeatures] = useState<string[]>([]);
  const [latitude, setLatitude] = useState("38.736946");
  const [longitude, setLongitude] = useState("-9.142685");
  const [images, setImages] = useState<string[]>(initialImages);
  const [imageCaptions, setImageCaptions] = useState<
    Record<
      string,
      {
        status: "idle" | "loading" | "done" | "error";
        text?: string;
        features?: string[];
        confianca?: "alta" | "media" | "baixa";
        titleSuggestions?: string[];
        shortDescription?: string;
        semanticKeywords?: string[];
        semanticPreferences?: string[];
      }
    >
  >({});
  const [isUploading, setIsUploading] = useState(false);
  const [contactPhone, setContactPhone] = useState("");
  const [pois, setPois] = useState<
    { id: string; name: string; category: string; lat: number; lng: number }[]
  >([]);
  const [poisLoading, setPoisLoading] = useState(false);
  const [showLeaflet, setShowLeaflet] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [showValidation, setShowValidation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiTitleSuggestions, setAiTitleSuggestions] = useState<string[]>([]);
  const [aiTitleLoading, setAiTitleLoading] = useState(false);
  const [aiTitleError, setAiTitleError] = useState("");
  const [lastTitleSourceKey, setLastTitleSourceKey] = useState("");
  const [wizardScriptsLoaded, setWizardScriptsLoaded] = useState(0);
  const [dropzoneScriptsLoaded, setDropzoneScriptsLoaded] = useState(0);
  const [dropzoneCount, setDropzoneCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const submitIntentRef = useRef(false);
  const wizardInitRef = useRef(false);
  const dropzoneRef = useRef<any>(null);
  const validateStepRef = useRef<(index: number) => boolean>(() => true);
  const submitRef = useRef<() => void>(() => {});
  const titleRequestRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const captionRequestRef = useRef<(url: string) => void>(() => {});

  const progress = useMemo(() => {
    return Math.round(((stepIndex + 1) / steps.length) * 100);
  }, [stepIndex]);

  const areaMood = useMemo(() => {
    if (!pois.length) {
      return {
        label: "Sem dados suficientes",
        tone: "text-zinc-500",
        details: "Clique no mapa para carregar pontos de interesse.",
      };
    }
    const counts: Record<string, number> = {};
    pois.forEach((poi) => {
      const key = poi.category || "poi";
      counts[key] = (counts[key] ?? 0) + 1;
    });

    const get = (keys: string[]) =>
      keys.reduce((sum, key) => sum + (counts[key] ?? 0), 0);

    const lively =
      get(["bar", "pub"]) * 3 +
      get(["restaurant", "cafe"]) * 2 +
      get(["bus_station"]) * 2;
    const calm =
      get(["park", "playground"]) * 3 +
      get(["school", "university"]) * 2 +
      get(["hospital", "clinic", "pharmacy"]) * 2;
    const neutral =
      get(["supermarket", "convenience", "bakery"]) +
      get(["bank", "post_office", "police", "fire_station", "parking"]) * 0.5;

    const score = lively - calm + neutral * 0.2;

    if (score >= 6) {
      return {
        label: "Área agitada",
        tone: "text-rose-600",
        details: "Alta concentração de bares, restaurantes e fluxo urbano.",
      };
    }
    if (score >= 2) {
      return {
        label: "Área moderadamente movimentada",
        tone: "text-amber-600",
        details: "Equilíbrio entre comércio e serviços locais.",
      };
    }
    if (score <= -4) {
      return {
        label: "Área calma",
        tone: "text-emerald-600",
        details: "Mais parques, escolas e serviços essenciais.",
      };
    }
    return {
      label: "Área equilibrada",
      tone: "text-sky-600",
      details: "Perfil misto com poucos polos de agitação.",
    };
  }, [pois]);

  const formattedLocation = useMemo(() => {
    return [city, council, district].filter(Boolean).join(" • ");
  }, [city, council, district]);

  const normalizeTitle = (value: string, max = 70) => {
    const normalized = value.replace(/\s+/g, " ").trim();
    if (normalized.length <= max) return normalized;
    return normalized.slice(0, Math.max(0, max)).trim();
  };

  const imageInsightItems = useMemo(() => {
    const items: string[] = [];
    Object.values(imageCaptions).forEach((caption) => {
      if (caption.status !== "done") return;
      if (caption.text?.trim()) items.push(caption.text.trim());
      if (caption.shortDescription?.trim()) {
        items.push(caption.shortDescription.trim());
      }
      if (caption.features?.length) {
        caption.features.forEach((feature) => {
          if (feature?.trim()) items.push(feature.trim());
        });
      }
      if (caption.semanticKeywords?.length) {
        caption.semanticKeywords.forEach((term) => {
          if (term?.trim()) items.push(term.trim());
        });
      }
      if (caption.semanticPreferences?.length) {
        caption.semanticPreferences.forEach((term) => {
          if (term?.trim()) items.push(term.trim());
        });
      }
      if (caption.titleSuggestions?.length) {
        caption.titleSuggestions.forEach((title) => {
          if (title?.trim()) items.push(title.trim());
        });
      }
    });
    const seen = new Set<string>();
    return items.filter((item) => {
      const normalized = item.toLowerCase();
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
  }, [imageCaptions]);

  const imageInsightKey = useMemo(
    () => imageInsightItems.join("|"),
    [imageInsightItems]
  );

  const generatedTitle = useMemo(
    () => aiTitleSuggestions[0] ?? "",
    [aiTitleSuggestions]
  );

  const descriptionSuggestions = useMemo(() => {
    const aiDescriptions = Object.values(imageCaptions)
      .map((caption) => caption.shortDescription?.trim() || "")
      .filter(Boolean);
    const summaries = Object.values(imageCaptions)
      .map((caption) => caption.text?.trim() || "")
      .filter(Boolean);
    const candidates = [...aiDescriptions, ...summaries]
      .map((item) => item.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    return Array.from(new Set(candidates)).slice(0, 3);
  }, [imageCaptions]);

  const semanticSuggestions = useMemo(() => {
    const terms = Object.values(imageCaptions)
      .flatMap((caption) => [
        ...(caption.semanticKeywords ?? []),
        ...(caption.semanticPreferences ?? []),
      ])
      .map((term) => term.trim())
      .filter(Boolean);
    const seen = new Set<string>();
    const active = new Set(tags.map((tag) => tag.toLowerCase()));
    const unique = terms.filter((term) => {
      const key = term.toLowerCase();
      if (seen.has(key) || active.has(key)) return false;
      seen.add(key);
      return true;
    });
    return unique.slice(0, 8);
  }, [imageCaptions, tags]);

  const aiEmbeddingText = useMemo(() => {
    const normalizedItems = imageInsightItems
      .map((item) => normalizeEmbeddingItem(item))
      .filter(Boolean);
    const seen = new Set<string>();
    const deduped = normalizedItems.filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum);
    const poiLines = hasCoords
      ? pois
          .map((poi) => {
            const distanceKm = haversineDistance(
              latNum,
              lngNum,
              poi.lat,
              poi.lng
            );
            const distanceM = Math.round(distanceKm * 1000);
            const label = categoryLabels[poi.category] ?? poi.category;
            const name = poi.name?.trim() ? ` ${poi.name.trim()}` : "";
            return { text: `${label}${name} a ${distanceM}m`, distanceM };
          })
          .sort((a, b) => a.distanceM - b.distanceM)
          .slice(0, 8)
          .map((item) => item.text)
      : [];

    const parts: string[] = [];
    if (deduped.length) {
      parts.push(deduped.join(". "));
    }
    if (pois.length) {
      parts.push(`Perfil da região: ${areaMood.label}. ${areaMood.details}`);
    }
    if (poiLines.length) {
      parts.push(`POIs próximos: ${poiLines.join("; ")}`);
    }
    return parts.map((item) => normalizeEmbeddingItem(item)).filter(Boolean).join(". ");
  }, [imageInsightItems, pois, areaMood, latitude, longitude]);

  const mapCenter = useMemo<[number, number]>(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return [lng, lat];
    }
    return [-9.142685, 38.736946];
  }, [latitude, longitude]);

  const showToast = (nextToast: Toast) => {
    setToast(nextToast);
    setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => {
    if (stepIndex === 2 && !title && generatedTitle) {
      setTitle(generatedTitle);
    }
  }, [stepIndex, title, generatedTitle]);

  useEffect(() => {
    setShowLeaflet(true);
  }, []);

  const validateStep = (index: number) => {
    if (index === 0) {
      return Boolean(images.filter(Boolean).length > 0 || dropzoneCount > 0);
    }
    if (index === 1) {
      return Boolean(address && city && latitude && longitude);
    }
    if (index === 2) {
      return Boolean(
        price &&
          rooms &&
          baths &&
          area &&
          offerType &&
          propertyType &&
          (title || generatedTitle)
      );
    }
    if (index === 3) {
      return Boolean(description);
    }
    if (index === 4) {
      return true;
    }
    return true;
  };

  const removeImage = (index: number) =>
    setImages((current) => {
      const url = current[index];
      if (url) {
        setImageCaptions((prev) => {
          const next = { ...prev };
          delete next[url];
          return next;
        });
      }
      return current.filter((_, idx) => idx !== index);
    });

  const removeImageByUrl = useCallback((url: string) => {
    if (!url) return;
    setImages((current) => current.filter((item) => item !== url));
    setImageCaptions((prev) => {
      const next = { ...prev };
      delete next[url];
      return next;
    });
    if (url.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
  }, []);

  const replaceImageUrl = useCallback((fromUrl: string, toUrl: string) => {
    if (!fromUrl || !toUrl) return;
    setImages((current) => {
      const next = current.map((item) => (item === fromUrl ? toUrl : item));
      return Array.from(new Set(next));
    });
    setImageCaptions((prev) => {
      if (!prev[fromUrl]) return prev;
      const next = { ...prev };
      next[toUrl] = next[fromUrl];
      delete next[fromUrl];
      return next;
    });
    if (fromUrl.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(fromUrl);
      } catch {
        // ignore
      }
    }
  }, []);

  const requestCaption = async (url: string) => {
    const absoluteUrl =
      url.startsWith("http://") || url.startsWith("https://")
        ? url
        : `${window.location.origin}${url}`;
    setImageCaptions((current) => ({
      ...current,
      [url]: { status: "loading" },
    }));
    try {
      const response = await fetch("/api/image-caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: absoluteUrl }),
      });
      if (!response.ok) {
        throw new Error("caption failed");
      }
      const data = (await response.json()) as {
        resumo_pt?: string;
        caption?: string;
        features?: string[];
        confianca?: "alta" | "media" | "baixa";
        short_description?: string;
        title_suggestions?: string[];
        semantic_keywords?: string[];
        semantic_preferences?: string[];
      };
      setImageCaptions((current) => ({
        ...current,
        [url]: {
          status: "done",
          text: data.resumo_pt ?? data.caption ?? "",
          features: Array.isArray(data.features) ? data.features : [],
          confianca: data.confianca,
          shortDescription: data.short_description ?? "",
          titleSuggestions: Array.isArray(data.title_suggestions)
            ? data.title_suggestions
            : [],
          semanticKeywords: Array.isArray(data.semantic_keywords)
            ? data.semantic_keywords
            : [],
          semanticPreferences: Array.isArray(data.semantic_preferences)
            ? data.semantic_preferences
            : [],
        },
      }));
    } catch {
      setImageCaptions((current) => ({
        ...current,
        [url]: { status: "error" },
      }));
    }
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append("files", file);
    });
    setIsUploading(true);
    try {
      const response = await fetch("/api/uploads/listings", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        showToast({
          type: "error",
          message: "Nao foi possivel enviar as fotos.",
        });
        return;
      }
      const data = (await response.json()) as { urls: string[] };
      setImages((current) => {
        const next = [...current, ...data.urls];
        return Array.from(new Set(next));
      });
      data.urls.forEach((url) => {
        requestCaption(url);
      });
    } catch {
      showToast({
        type: "error",
        message: "Erro ao comunicar com o servidor.",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const toggleBadge = (
    current: string[],
    value: string,
    setter: (next: string[]) => void
  ) => {
    if (current.includes(value)) {
      setter(current.filter((item) => item !== value));
      return;
    }
    setter([...current, value]);
  };

  const fetchPois = async (lat: number, lng: number) => {
    setPoisLoading(true);
    try {
      const radius = 800;
      const query = `
        [out:json][timeout:25];
        (
          node["amenity"~"bar|pub|restaurant|cafe|hospital|clinic|pharmacy|school|university|bus_station|parking|bank|police|fire_station|post_office"](around:${radius},${lat},${lng});
          node["shop"~"supermarket|convenience|bakery"](around:${radius},${lat},${lng});
          node["leisure"~"park|playground|fitness_centre"](around:${radius},${lat},${lng});
        );
        out body;
      `;
      const response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!response.ok) {
        setPois([]);
        return;
      }
      const data = await response.json();
      const items =
        data?.elements
          ?.map((item: any) => {
            const name = item.tags?.name?.trim() || "";
            if (!name) return null;
            const category =
              item.tags?.amenity ||
              item.tags?.shop ||
              item.tags?.leisure ||
              "poi";
            return {
              id: `${item.type}-${item.id}`,
              name,
              category,
              lat: item.lat,
              lng: item.lon,
            };
          })
          .filter(Boolean)
          .slice(0, 20) ?? [];
      setPois(items);
    } catch {
      setPois([]);
    } finally {
      setPoisLoading(false);
    }
  };

  const handleMapClick = (payload: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
    council?: string;
    district?: string;
  }) => {
    setLatitude(payload.lat.toFixed(6));
    setLongitude(payload.lng.toFixed(6));
    if (payload.address) setAddress(payload.address);
    if (payload.city) setCity(payload.city);
    if (payload.council) setCouncil(payload.council);
    if (payload.district) setDistrict(payload.district);
    fetchPois(payload.lat, payload.lng);
  };

  const requestTitleSuggestions = useCallback(async () => {
    if (aiTitleLoading) return;
    if (!imageInsightItems.length) return;
    if (imageInsightKey && imageInsightKey === lastTitleSourceKey) return;
    setAiTitleLoading(true);
    setAiTitleError("");
    try {
      const response = await fetch("/api/title-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: imageInsightItems }),
      });
      if (!response.ok) {
        throw new Error("title suggestions failed");
      }
      const data = (await response.json()) as { titles?: string[] };
      const titles = Array.isArray(data.titles) ? data.titles : [];
      const cleaned = Array.from(
        new Set(
          titles.map((item) => normalizeTitle(String(item ?? ""))).filter(Boolean)
        )
      ).slice(0, 5);
      setAiTitleSuggestions(cleaned);
      setLastTitleSourceKey(imageInsightKey);
      if (!title && cleaned[0]) {
        setTitle(cleaned[0]);
      }
    } catch {
      setAiTitleError(
        "Nao foi possivel gerar titulos. Tente novamente mais tarde."
      );
      setAiTitleSuggestions([]);
    } finally {
      setAiTitleLoading(false);
    }
  }, [
    aiTitleLoading,
    imageInsightItems,
    imageInsightKey,
    lastTitleSourceKey,
    title,
  ]);

  useEffect(() => {
    if (
      stepIndex > 0 &&
      imageInsightItems.length &&
      !aiTitleSuggestions.length &&
      !aiTitleLoading
    ) {
      void requestTitleSuggestions();
    }
  }, [
    stepIndex,
    imageInsightItems.length,
    aiTitleSuggestions.length,
    aiTitleLoading,
    requestTitleSuggestions,
  ]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!submitIntentRef.current) {
      return;
    }
    submitIntentRef.current = false;
    if (loading) return;
    if (!validateStep(stepIndex)) {
      setShowValidation(true);
      return;
    }
    const finalTitle = title || generatedTitle;
    if (!finalTitle) {
      setShowValidation(true);
      setStepIndex(0);
      return;
    }
    setLoading(true);

    const normalizedTags = propertyType
      ? Array.from(new Set([propertyType, ...tags]))
      : tags;

    const payload = {
      title: finalTitle,
      location: formattedLocation || city || "Localizacao",
      address,
      price: Number(price.replace(/\D/g, "")),
      rooms: Number(rooms),
      baths: Number(baths),
      area: Number(area),
      offerType,
      propertyType,
      yearBuilt: yearBuilt ? Number(yearBuilt) : null,
      condoFee: condoFee ? Number(condoFee) : null,
      imi: imi ? Number(imi) : null,
      energy,
      description,
      tags: normalizedTags,
      features,
      images: images.filter(Boolean),
      latitude: Number(latitude),
      longitude: Number(longitude),
      aiEmbeddingText,
    };

    try {
      if (contactPhone) {
        await fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: contactPhone }),
        });
      }
    } catch {
      // Ignore phone update failures for now.
    }

    try {
      const response = await fetch("/api/advertiser/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        showToast({
          type: "error",
          message: "Nao foi possivel cadastrar o imovel.",
        });
        return;
      }
      showToast({ type: "success", message: "Imovel cadastrado com sucesso." });
    } catch {
      showToast({
        type: "error",
        message: "Erro ao comunicar com o servidor.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = () => {
    submitIntentRef.current = true;
    formRef.current?.requestSubmit();
  };

  const wizardReady = wizardScriptsLoaded >= 2;
  const dropzoneReady = dropzoneScriptsLoaded >= 1;

  useEffect(() => {
    if (!wizardReady || wizardInitRef.current) return;
    const $ = (window as any).jQuery as any;
    if (!$ || !$.fn?.steps) return;
    const wizard = $("#listing-wizard");
    if (!wizard.length) return;
    wizard.steps({
      headerTag: "h4",
      bodyTag: "fieldset",
      transitionEffect: "slideLeft",
    });
    wizardInitRef.current = true;
    return () => {
      try {
        wizard.steps("destroy");
      } catch {
        // ignore
      }
      wizardInitRef.current = false;
    };
  }, [wizardReady]);

  useEffect(() => {
    if (!dropzoneReady) return;
    const Dropzone = (window as any).Dropzone as any;
    if (!Dropzone) return;
    Dropzone.autoDiscover = false;
    const element = document.getElementById("listing-dropzone");
    if (!element) return;
    if ((element as any).dropzone) {
      try {
        (element as any).dropzone.destroy();
      } catch {
        // ignore
      }
    }
    const dz = new Dropzone(element, {
      url: "/api/uploads/listings",
      paramName: "files",
      uploadMultiple: true,
      parallelUploads: 5,
      maxFilesize: 10,
      acceptedFiles: "image/*",
      addRemoveLinks: true,
      previewsContainer: "#listing-dropzone-previews",
      clickable: "#listing-dropzone",
      dictDefaultMessage: "Arraste as imagens aqui ou clique para selecionar.",
    });
    return () => {
      try {
        dz.destroy();
      } catch {
        // ignore
      }
    };
  }, [dropzoneReady]);
  useEffect(() => {
    validateStepRef.current = validateStep;
  }, [
    images,
    dropzoneCount,
    address,
    city,
    latitude,
    longitude,
    price,
    rooms,
    baths,
    area,
    offerType,
    propertyType,
    title,
    generatedTitle,
    description,
  ]);

  useEffect(() => {
    submitRef.current = handleCreateSubmit;
  }, [handleCreateSubmit]);

  useEffect(() => {
    titleRequestRef.current = requestTitleSuggestions;
  }, [requestTitleSuggestions]);

  useEffect(() => {
    captionRequestRef.current = requestCaption;
  }, [requestCaption]);

  return (
  <>
    <link rel="stylesheet" href="/admin/vendor/dropzone/dist/dropzone.css" />
    <Script
      src="/admin/vendor/jquery/dist/jquery.js"
      strategy="afterInteractive"
      onLoad={() => setWizardScriptsLoaded((prev) => prev + 1)}
    />
    <Script
      src="/admin/vendor/jquery-steps/build/jquery.steps.js"
      strategy="afterInteractive"
      onLoad={() => setWizardScriptsLoaded((prev) => prev + 1)}
    />
    <Script
      src="/admin/vendor/dropzone/dist/dropzone.js"
      strategy="afterInteractive"
      onLoad={() => setDropzoneScriptsLoaded((prev) => prev + 1)}
    />
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Cadastrar imóvel
          <small>Wizard de cadastro (mock)</small>
        </div>
      </div>

      <div className="container container-lg">
        <div className="card card-default">
          <div className="card-body">
            <div id="listing-wizard" style={{ minHeight: 520 }}>
              <h4>Imagens</h4>
              <fieldset style={{ maxHeight: 420, overflowY: "auto" }}>
                <div className="form-group">
                  <label>Upload de fotos</label>
                  <div
                    id="listing-dropzone"
                    className="dropzone mb-3 card d-flex flex-row justify-content-center flex-wrap"
                  >
                    <div className="dz-message" data-dz-message>
                      <span>Arraste as imagens aqui ou clique para selecionar.</span>
                    </div>
                    <div id="listing-dropzone-previews" className="dropzone-previews w-100"></div>
                  </div>
                </div>
              </fieldset>

              <h4>Localização</h4>
              <fieldset style={{ maxHeight: 420, overflowY: "auto" }}>
                <div className="form-group">
                  <label>Mapa</label>
                  <div className="border rounded" style={{ height: 320, overflow: "hidden" }}>
                    {showLeaflet ? (
                      <LeafletMapClient
                        className="h-100 w-100"
                        center={mapCenter}
                        zoom={14}
                        showMarker
                        markerColor="#0ea5e9"
                        markers={pois.map((poi) => ({
                          id: poi.id,
                          coordinates: [poi.lng, poi.lat],
                          label: poi.name.length > 8 ? poi.name.slice(0, 8) + "…" : poi.name,
                        }))}
                        onMapClick={handleMapClick}
                      />
                    ) : (
                      <div className="h-100 w-100 bg-light" />
                    )}
                  </div>
                  <small className="text-muted">
                    Clique no mapa para posicionar o marcador e preencher a morada.
                  </small>
                </div>

                <div className="form-row">
                  <div className="form-group col-md-6">
                    <label>Morada</label>
                    <input
                      className="form-control"
                      placeholder="Rua..."
                      value={address}
                      onChange={(event) => setAddress(event.target.value)}
                    />
                  </div>
                  <div className="form-group col-md-6">
                    <label>Cidade</label>
                    <input
                      className="form-control"
                      placeholder="Ex: Lisboa"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group col-md-6">
                    <label>Concelho</label>
                    <input
                      className="form-control"
                      placeholder="Ex: Lisboa"
                      value={council}
                      onChange={(event) => setCouncil(event.target.value)}
                    />
                  </div>
                  <div className="form-group col-md-6">
                    <label>Distrito</label>
                    <input
                      className="form-control"
                      placeholder="Ex: Lisboa"
                      value={district}
                      onChange={(event) => setDistrict(event.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group col-md-6">
                    <label>Latitude</label>
                    <input
                      className="form-control"
                      placeholder="38.736946"
                      value={latitude}
                      onChange={(event) => setLatitude(event.target.value)}
                    />
                  </div>
                  <div className="form-group col-md-6">
                    <label>Longitude</label>
                    <input
                      className="form-control"
                      placeholder="-9.142685"
                      value={longitude}
                      onChange={(event) => setLongitude(event.target.value)}
                    />
                  </div>
                </div>

                <div className="alert alert-light">
                  <strong>{areaMood.label}</strong>
                  <div className="small text-muted">{areaMood.details}</div>
                </div>
                <div className="small text-muted">
                  {poisLoading ? "A carregar POIs..." : `${pois.length} pontos de interesse encontrados`}
                </div>
              </fieldset>

              <h4>Informações</h4>
              <fieldset style={{ maxHeight: 420, overflowY: "auto" }}>
                <div className="form-row">
                  <div className="form-group col-md-4">
                    <label>Preço</label>
                    <input className="form-control" placeholder="€" />
                  </div>
                  <div className="form-group col-md-4">
                    <label>Quartos</label>
                    <input className="form-control" placeholder="2" />
                  </div>
                  <div className="form-group col-md-4">
                    <label>Área (m²)</label>
                    <input className="form-control" placeholder="80" />
                  </div>
                </div>
              </fieldset>

              <h4>Descrição</h4>
              <fieldset style={{ maxHeight: 420, overflowY: "auto" }}>
                <div className="form-group">
                  <label>Descrição</label>
                  <textarea className="form-control" rows={4} placeholder="Descrição do imóvel..." />
                </div>
                <button className="btn btn-primary" type="button">Publicar</button>
              </fieldset>
            </div>
          </div>
        </div>
      </div>
    </div>
  </>
);

}
