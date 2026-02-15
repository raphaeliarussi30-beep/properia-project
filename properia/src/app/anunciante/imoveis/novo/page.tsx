"use client";

import type { DragEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

const LeafletMapClient = dynamic(
  () => import("@/components/map/LeafletMapClient").then((mod) => mod.LeafletMapClient),
  { ssr: false }
);
const ReactSelect = dynamic(() => import("react-select"), { ssr: false });

const propertyOptions = [
  { value: "Apartamento", label: "Apartamento" },
  { value: "Moradia", label: "Moradia" },
  { value: "Moradia Geminada", label: "Moradia geminada" },
  { value: "Moradia em Banda", label: "Moradia em banda" },
  { value: "Moradia Isolada", label: "Moradia isolada" },
  { value: "Andar de Moradia", label: "Andar de moradia" },
  { value: "Duplex", label: "Duplex" },
  { value: "Triplex", label: "Triplex" },
  { value: "Studio", label: "Estúdio" },
  { value: "Loft", label: "Loft" },
  { value: "Penthouse", label: "Penthouse" },
  { value: "Quinta", label: "Quinta" },
  { value: "Quintinha", label: "Quintinha" },
  { value: "Terreno", label: "Terreno" },
  { value: "Terreno Urbano", label: "Terreno urbano" },
  { value: "Terreno Rústico", label: "Terreno rústico" },
  { value: "Lote", label: "Lote" },
  { value: "Armazém", label: "Armazém" },
  { value: "Loja", label: "Loja" },
  { value: "Escritório", label: "Escritório" },
  { value: "Prédio", label: "Prédio" },
  { value: "Garagem", label: "Garagem" },
  { value: "Box", label: "Box" },
  { value: "Estacionamento", label: "Estacionamento" },
  { value: "Hotel", label: "Hotel" },
  { value: "Alojamento Local", label: "Alojamento local" },
  { value: "Turismo Rural", label: "Turismo rural" },
  { value: "Herdade", label: "Herdade" },
  { value: "Outro", label: "Outro" },
];
const offerOptions = [
  { value: "Venda", label: "Venda" },
  { value: "Arrendamento", label: "Arrendamento" },
];

const selectStyles = {
  control: (base: any) => ({
    ...base,
    minHeight: 38,
    borderColor: "#dde6e9",
    boxShadow: "none",
    ":hover": { borderColor: "#cfd8dc" },
  }),
  valueContainer: (base: any) => ({ ...base, padding: "0 0.75rem" }),
  input: (base: any) => ({ ...base, margin: 0, padding: 0 }),
  indicatorsContainer: (base: any) => ({ ...base, height: 38 }),
  menu: (base: any) => ({ ...base, zIndex: 20 }),
};

const toNumber = (value: string) => {
  const cleaned = value.replace(/[^\d.-]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
};

const sanitizeInt = (value: string, min?: number, max?: number, allowNegative = false) => {
  const cleaned = value.replace(allowNegative ? /[^\d-]/g : /\D/g, "");
  if (!cleaned) return "";
  let num = Number(cleaned);
  if (!Number.isFinite(num)) return "";
  if (!allowNegative && num < 0) num = Math.abs(num);
  if (typeof min === "number") num = Math.max(min, num);
  if (typeof max === "number") num = Math.min(max, num);
  return String(num);
};

const sanitizeIntInput = (value: string, allowNegative = false) => {
  const cleaned = value.replace(allowNegative ? /[^\d-]/g : /\D/g, "");
  if (!cleaned) return "";
  let num = Number(cleaned);
  if (!Number.isFinite(num)) return "";
  if (!allowNegative && num < 0) num = Math.abs(num);
  return String(num);
};

const clampIntValue = (value: string, min?: number, max?: number) => {
  if (!value) return "";
  let num = Number(value);
  if (!Number.isFinite(num)) return "";
  if (typeof min === "number") num = Math.max(min, num);
  if (typeof max === "number") num = Math.min(max, num);
  return String(num);
};

const sanitizeDecimal = (value: string) => {
  let cleaned = value.replace(/[^\d.-]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot !== -1) {
    cleaned =
      cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
  }
  const firstMinus = cleaned.indexOf("-");
  if (firstMinus > 0) {
    cleaned = cleaned.replace(/-/g, "");
  } else if (firstMinus === 0) {
    cleaned = "-" + cleaned.slice(1).replace(/-/g, "");
  }
  return cleaned;
};

const formatCurrencyInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `€ ${grouped}`;
};

const buildDetails = (roomsValue: string, bathsValue: string, areaValue: string) => {
  const parts: string[] = [];
  const roomsNum = toNumber(roomsValue);
  const bathsNum = toNumber(bathsValue);
  const areaNum = toNumber(areaValue);
  if (roomsNum) parts.push(`T${roomsNum}`);
  if (bathsNum) parts.push(`${bathsNum} banhos`);
  if (areaNum) parts.push(`${areaNum} m2`);
  return parts.join(", ");
};
/*
const toNumberSafe = (value: string) => {
  const parsed = Number(String(value).replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}; */
/*
const formatWalkMinutes = (meters?: number | null) => {
  if (!meters || !Number.isFinite(meters) || meters <= 0) return null;
  const minutes = Math.max(1, Math.round(meters / 80));
  return `${minutes} min a pé`;
}; */
/*
const normalizeType = (value: string) => {
  if (!value) return "Imóvel";
  const trimmed = value.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}; */



// autoCopy.ts

// -----------------------------
// Helpers
// -----------------------------
const toNumberSafe = (value: unknown): number | undefined => {
  if (value === null || value === undefined) return undefined;
  const s = String(value).trim().replace(",", ".");
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
};

const clampTitle = (title: string, max = 70) => {
  const t = title.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1).trimEnd() + "…";
};

const normalizeType = (raw: string) => {
  const s = String(raw || "").trim().toLowerCase();

  // Map the most common types (extend freely)
  const map: Record<string, string> = {
    apartamento: "Apartamento",
    apt: "Apartamento",
    ap: "Apartamento",
    moradia: "Moradia",
    casa: "Moradia",
    "casa/moradia": "Moradia",
    studio: "Estúdio",
    "t0": "Estúdio",
    loft: "Loft",
    duplex: "Duplex",
    terreno: "Terreno",
    garagem: "Garagem",
    loja: "Loja",
    escritorio: "Escritório",
    escritório: "Escritório",
  };

  if (!s) return "Imóvel";

  // If exact match
  if (map[s]) return map[s];

  // If contains keywords
  if (s.includes("apart")) return "Apartamento";
  if (s.includes("morad") || s.includes("casa")) return "Moradia";
  if (s.includes("estud") || s.includes("t0")) return "Estúdio";
  if (s.includes("loft")) return "Loft";
  if (s.includes("duplex")) return "Duplex";

  // Fallback: Title Case-ish
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const formatWalkMinutes = (meters: number) => {
  const m = Math.max(0, Math.round(meters));
  const min = Math.max(1, Math.round(m / 80)); // ~80 m/min
  // UX-friendly buckets
  if (min <= 5) return "~5 min a pé";
  if (min <= 10) return "~10 min a pé";
  if (min <= 15) return "~15 min a pé";
  if (min <= 20) return "~20 min a pé";
  return "20+ min a pé";
};

const isValidArea = (n?: number) => typeof n === "number" && n >= 25 && n <= 1000;

const hasFeature = (features: string[], needle: string) =>
  (features || []).some((f) => String(f).toLowerCase().includes(needle.toLowerCase()));

// Remove duplicated sentences and super-long copy
const finalizeText = (sentences: string[], maxChars = 420) => {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const s of sentences) {
    const clean = s.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }

  let text = out.join(" ");
  if (text.length > maxChars) text = text.slice(0, maxChars - 1).trimEnd() + "…";
  return text;
};

// -----------------------------
// Title
// -----------------------------
export const buildAutoTitle = (input: {
  propertyType: string;
  rooms: string;
  city: string;
  district: string;
  council: string;
  poiSummary?: Record<string, unknown> | null;
  signals?: Record<string, unknown> | null;
}) => {
  const typeLabel = normalizeType(input.propertyType || "Imóvel");
  const roomsNum = toNumberSafe(input.rooms);
  const roomLabel = roomsNum ? `T${roomsNum}` : "";

  const poi = (input.poiSummary || null) as { mt?: number; sc?: number } | null;
  const signals = (input.signals || null) as { r?: number; nr?: number } | null;

  let differential = "";
  if (signals?.r !== undefined && signals.r >= 0.75) differential = "remodelado";
  else if (signals?.nr !== undefined && signals.nr >= 0.7) differential = "para remodelar";
  else if (poi?.mt !== undefined && poi.mt > 0 && poi.mt < 600) differential = "perto do metro";
  else if (poi?.sc !== undefined && poi.sc > 0 && poi.sc < 800) differential = "perto de escolas";

  const zone = input.district || input.city || input.council || "Portugal";

  const title = [typeLabel, roomLabel, differential, "em", zone]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return clampTitle(title);
};

// -----------------------------
// Description
// -----------------------------
export const buildAutoDescription = (input: {
  propertyType: string;
  rooms: string;
  baths: string;
  area: string;
  city: string;
  district: string;
  council: string;
  features: string[];
  poiSummary?: Record<string, unknown> | null;
  signals?: Record<string, unknown> | null;
}) => {
  const typeLabel = normalizeType(input.propertyType || "Imóvel");

  const roomsNum = toNumberSafe(input.rooms);
  const bathsNum = toNumberSafe(input.baths);
  const areaNum = toNumberSafe(input.area);

  const zone = input.district || input.city || input.council || "Portugal";
  const sentences: string[] = [];

  // If we truly have no meaningful info, return empty (as requested)
  if (!roomsNum && !zone && !typeLabel) return "";

  const tipologia = roomsNum ? `T${roomsNum}` : "";
  sentences.push(`${typeLabel}${tipologia ? ` ${tipologia}` : ""} em ${zone}.`);

  // Interior facts only
  const interiorParts: string[] = [];
  if (roomsNum) interiorParts.push(`${roomsNum} quartos`);
  if (bathsNum) interiorParts.push(`${bathsNum} casas de banho`);
  if (isValidArea(areaNum)) interiorParts.push(`${areaNum} m²`);

  const featureList = (input.features || []).filter(Boolean).slice(0, 3);
  if (featureList.length) interiorParts.push(`inclui ${featureList.join(", ")}`);

  if (interiorParts.length) {
    sentences.push(`Interior com ${interiorParts.join(", ")}.`);
  }

  // Image-based inference (with guards)
  const signals = (input.signals || null) as
    | { r?: number; nr?: number; b?: number; ba?: number; c?: number; iq?: number }
    | null;

  const allowImageClaims =
    (signals?.c === undefined || signals.c >= 0.5) &&
    (signals?.iq === undefined || signals.iq >= 0.7);

  if (allowImageClaims && signals) {
    // State first
    if (signals.nr !== undefined && signals.nr >= 0.7) {
      sentences.push("Pelas imagens, aparenta precisar de obras.");
    } else if (signals.r !== undefined && signals.r >= 0.75) {
      sentences.push("Pelas imagens, aparenta estar remodelado.");
    }

    // One extra, if strong: light
    if (signals.b !== undefined && signals.b >= 0.7) {
      sentences.push("Pelas imagens, aparenta ter boa luz natural.");
    }

    // Balcony only if NOT already in factual features
    if (
      signals.ba !== undefined &&
      signals.ba >= 0.6 &&
      !hasFeature(input.features || [], "varanda")
    ) {
      sentences.push("Pelas imagens, aparenta ter varanda.");
    }
  }

  // POIs (minutes walk)
  const poi = (input.poiSummary || null) as { mt?: number; sc?: number; sp?: number } | null;
  const proximity: string[] = [];
  if (poi?.mt && poi.mt > 0 && poi.mt < 2000) proximity.push(`metro a ${formatWalkMinutes(poi.mt)}`);
  if (poi?.sc && poi.sc > 0 && poi.sc < 2000) proximity.push(`escolas a ${formatWalkMinutes(poi.sc)}`);
  if (poi?.sp && poi.sp > 0 && poi.sp < 2000) proximity.push(`supermercado a ${formatWalkMinutes(poi.sp)}`);

  if (proximity.length) {
    sentences.push(`Nas proximidades: ${proximity.slice(0, 3).join(", ")}.`);
  }

  // Closing (contextual, no hype)
  if (poi?.mt && poi.mt > 0 && poi.mt < 700) {
    sentences.push("Boa opção para quem valoriza mobilidade e serviços por perto.");
  } else {
    sentences.push(`Boa opção para quem procura viver em ${zone} com serviços próximos.`);
  }

  return finalizeText(sentences, 420);
};


export default function NewListingPage() {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [council, setCouncil] = useState("");
  const [district, setDistrict] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [price, setPrice] = useState("€ 1.250");
  const [rooms, setRooms] = useState("2");
  const [baths, setBaths] = useState("2");
  const [area, setArea] = useState("85");
  const [title, setTitle] = useState("Apartamento moderno com varanda");
  const [propertyType, setPropertyType] = useState("Apartamento");
  const [offerType, setOfferType] = useState("Arrendamento");
  const [isPetFriendly, setIsPetFriendly] = useState(true);
  const [condoFee, setCondoFee] = useState("€ 45");
  const [imi, setImi] = useState("€ 220");
  const [yearBuilt, setYearBuilt] = useState("2018");
  const [floor, setFloor] = useState("3");
  const [description, setDescription] = useState(
    "Apartamento com boa luz natural e acabamentos modernos. Sala ampla, cozinha equipada e varanda."
  );
  const [features, setFeatures] = useState<string[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [gptSignalsPreview, setGptSignalsPreview] = useState<Record<string, unknown> | null>(null);
  const [photoFiles, setPhotoFiles] = useState<Map<string, File>>(new Map());
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [inputVersion, setInputVersion] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [publishing, setPublishing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [pois, setPois] = useState<
    { name: string; type: string; distance: number; lat: number; lng: number }[]
  >([]);
  const [poiSummary, setPoiSummary] = useState<Record<string, unknown> | null>(null);
  const [poiNearestByCategory, setPoiNearestByCategory] = useState<
    { type: string; name: string; distance: number }[]
  >([]);
  const [poisLoading, setPoisLoading] = useState(false);
  const [geocodeLoading, setGeocodeLoading] = useState(false);
  const [geocodeError, setGeocodeError] = useState("");
  const [showPoisModal, setShowPoisModal] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const autoTitle = useMemo(
    () =>
      buildAutoTitle({
        propertyType,
        rooms,
        city,
        district,
        council,
        poiSummary,
        signals: gptSignalsPreview,
      }),
    [propertyType, rooms, city, district, council, poiSummary, gptSignalsPreview]
  );

  const autoDescription = useMemo(
    () =>
      buildAutoDescription({
        propertyType,
        rooms,
        baths,
        area,
        city,
        district,
        council,
        features,
        poiSummary,
        signals: gptSignalsPreview,
      }),
    [
      propertyType,
      rooms,
      baths,
      area,
      city,
      district,
      council,
      features,
      poiSummary,
      gptSignalsPreview,
    ]
  );

  useEffect(() => {
    if (autoTitle && autoTitle !== title) {
      setTitle(autoTitle);
    }
  }, [autoTitle, title]);

  useEffect(() => {
    if (autoDescription && autoDescription !== description) {
      setDescription(autoDescription);
    }
  }, [autoDescription, description]);

  const mapCenter = useMemo<[number, number]>(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [39.5, -8.0];
    return [lat, lng];
  }, [latitude, longitude]);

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

  const handleGeocode = async () => {
    if (!address.trim()) {
      setGeocodeError("Informe a morada.");
      return;
    }
    setGeocodeLoading(true);
    setGeocodeError("");
    try {
      const buildQuery = (parts: string[]) =>
        encodeURIComponent(parts.filter(Boolean).join(", "));
      const baseParts = [
        address.trim(),
        city.trim(),
        council.trim(),
        district.trim(),
        "Portugal",
      ];
      const primaryQuery = buildQuery(baseParts);
      const fallbackQuery = buildQuery([address.trim(), "Portugal"]);
      const postalOnlyQuery = "";

      const search = async (query: string) => {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&countrycodes=pt&q=${query}`
        );
        if (!response.ok) return [] as Array<Record<string, any>>;
        return (await response.json()) as Array<Record<string, any>>;
      };

      let data = await search(primaryQuery);
      if (!data.length && fallbackQuery) {
        data = await search(fallbackQuery);
      }
      if (!data.length) {
        setGeocodeError("Endereço não encontrado. Tente adicionar a cidade.");
        return;
      }

      const result = data[0];
      const lat = Number(result.lat);
      const lng = Number(result.lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setLatitude(lat.toFixed(6));
        setLongitude(lng.toFixed(6));
        fetchPois(lat, lng);
      }
      const addressData = result.address ?? {};
      if (addressData.road || addressData.house_number) {
        const road = [addressData.road, addressData.house_number].filter(Boolean).join(" ");
        setAddress(road);
      }
      if (addressData.city || addressData.town || addressData.village) {
        setCity(addressData.city || addressData.town || addressData.village);
      }
      if (addressData.county) {
        setCouncil(addressData.county);
      }
      if (addressData.state || addressData.region) {
        setDistrict(addressData.state || addressData.region);
      }
    } catch {
      setGeocodeError("Erro ao buscar o endereço.");
    } finally {
      setGeocodeLoading(false);
    }
  };

  const addFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const nextUrls: string[] = [];
    const nextMap = new Map(photoFiles);
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      nextUrls.push(url);
      nextMap.set(url, file);
    });
    setPhotoFiles(nextMap);
    setPreviewUrls((prev) => Array.from(new Set([...prev, ...nextUrls])));
    setInputVersion((prev) => prev + 1);
    setErrors((prev) => {
      if (!prev.photos) return prev;
      const { photos, ...rest } = prev;
      return rest;
    });
  };

  const removePhoto = (url: string) => {
    setPreviewUrls((prev) => prev.filter((item) => item !== url));
    setPhotoFiles((prev) => {
      const next = new Map(prev);
      if (next.has(url)) {
        URL.revokeObjectURL(url);
        next.delete(url);
      }
      return next;
    });
  };

  const uploadPhotos = async (listingId?: string) => {
    if (!photoFiles.size) return [];
    setUploadingPhotos(true);
    try {
      const files = Array.from(photoFiles.entries()).map(([url, file]) => ({
        url,
        file,
      }));
      const response = await fetch("/api/uploads/listings/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          files: files.map(({ file }) => ({ name: file.name, type: file.type })),
        }),
      });
      if (!response.ok) {
        return [];
      }
      const data = await response.json();
      const items = Array.isArray(data?.items) ? data.items : [];

      await Promise.all(
        items.map(async (item: any, index: number) => {
          const file = files[index]?.file;
          if (!file) return;
          await fetch(item.uploadUrl, {
            method: "PUT",
            headers: {
              "Content-Type": file.type || "image/jpeg",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
            body: file,
          });
        })
      );

      return items.map((item: any) => item.cdnUrl).filter(Boolean);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  };

  const fetchPois = async (lat: number, lng: number) => {
    setPoisLoading(true);
    try {
      const response = await fetch(
        `/api/pois?lat=${lat}&lng=${lng}&debug=true`
      );
      if (!response.ok) {
        setPois([]);
        setPoiSummary(null);
        setPoiNearestByCategory([]);
        return;
      }
      const data = await response.json();
      if (data?.summary) {
        setPoiSummary(data.summary);
      } else {
        setPoiSummary(data);
      }
      const list = Array.isArray(data?.pois)
        ? data.pois.filter((poi: { type?: string }) => poi?.type !== "bus")
        : [];
      setPois(list);
      if (list.length) {
        const canonical = (type: string) => {
          if (type === "green_area") return "park";
          return type;
        };
        const byType = new Map<string, { type: string; name: string; distance: number }>();
        list.forEach((poi: { name: string; type: string; distance: number }) => {
          const key = canonical(String(poi.type));
          const current = byType.get(key);
          if (!current || poi.distance < current.distance) {
            byType.set(key, { type: key, name: poi.name, distance: poi.distance });
          }
        });
        setPoiNearestByCategory(Array.from(byType.values()));
      } else {
        setPoiNearestByCategory([]);
      }
    } catch {
      setPois([]);
      setPoiSummary(null);
      setPoiNearestByCategory([]);
    } finally {
      setPoisLoading(false);
    }
  };

  const formatDistance = (distanceKm: number) => {
    if (!Number.isFinite(distanceKm)) return "";
    const meters = Math.round(distanceKm * 1000);
    if (meters < 1000) return `${meters} m`;
    return `${(distanceKm).toFixed(1)} km`;
  };
  const formatMeters = (meters: number) => {
    if (!Number.isFinite(meters)) return "";
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(1)} km`;
  };
  const getPoiIcon = (type: string) => {
    const normalized = type.toLowerCase();
    if (normalized.includes("metro") || normalized.includes("estação")) return "fa-subway";
    if (normalized.includes("escola")) return "fa-school";
    if (normalized.includes("hospital") || normalized.includes("saude")) return "fa-hospital";
    if (normalized.includes("supermerc") || normalized.includes("mercado")) return "fa-shopping-basket";
    if (normalized.includes("restaurante") || normalized.includes("cafe")) return "fa-utensils";
    if (normalized.includes("parque") || normalized.includes("jardim")) return "fa-tree";
    if (normalized.includes("farmacia")) return "fa-prescription-bottle-alt";
    return "fa-map-marker-alt";
  };

  useEffect(() => {
    const $ = (window as any).jQuery as any;
    if (!$ || !$.fn?.chosen) return;
    const init = () => {
      const selects = $(".chosen-select");
      if (selects.length) selects.chosen({ width: "100%" });
    };
    const timer = window.setTimeout(init, 0);
    return () => {
      window.clearTimeout(timer);
      if ($ && $.fn?.chosen) {
        $(".chosen-select").chosen("destroy");
      }
    };
  }, []);

  const toggleFeature = (value: string) => {
    setFeatures((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
    setErrors((prev) => {
      if (!prev.features) return prev;
      const { features, ...rest } = prev;
      return rest;
    });
  };

  const handleSave = async () => {
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = "Campo obrigatório.";
    if (!price.trim()) nextErrors.price = "Campo obrigatório.";
    if (!rooms.trim()) nextErrors.rooms = "Campo obrigatório.";
    if (!baths.trim()) nextErrors.baths = "Campo obrigatório.";
    if (!area.trim()) nextErrors.area = "Campo obrigatório.";
    if (!address.trim()) nextErrors.address = "Campo obrigatório.";
    if (!city.trim()) nextErrors.city = "Campo obrigatório.";
    if (previewUrls.length === 0) nextErrors.photos = "Adicione pelo menos 1 foto.";
    if (features.length === 0) nextErrors.features = "Selecione ao menos 1 diferencial.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      window.setTimeout(() => {
        const order = [
          "title",
          "price",
          "rooms",
          "baths",
          "area",
          "address",
          "city",
          "photos",
          "features",
        ];
        const first = order.find((key) => nextErrors[key]);
        if (!first) return;
        const el = document.querySelector(`[data-field="${first}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 0);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title,
        propertyType,
        offerType,
        rooms,
        baths,
        area,
        yearBuilt,
        floor,
        price,
        address,
        city,
        council,
        district,
        latitude,
        longitude,
        condoFee,
        imi,
        description,
        features,
        previewUrls,
      };
      // TODO: trocar por POST /api/listings
      console.log("Salvar imóvel (mock)", payload);
      alert("Rascunho salvo com sucesso.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (publishing) return;
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = "Campo obrigatório.";
    if (!price.trim()) nextErrors.price = "Campo obrigatório.";
    if (!rooms.trim()) nextErrors.rooms = "Campo obrigatório.";
    if (!baths.trim()) nextErrors.baths = "Campo obrigatório.";
    if (!area.trim()) nextErrors.area = "Campo obrigatório.";
    if (!address.trim()) nextErrors.address = "Campo obrigatório.";
    if (!city.trim()) nextErrors.city = "Campo obrigatório.";
    if (previewUrls.length === 0) nextErrors.photos = "Adicione pelo menos 1 foto.";
    if (features.length === 0) nextErrors.features = "Selecione ao menos 1 diferencial.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      window.setTimeout(() => {
        const order = [
          "title",
          "price",
          "rooms",
          "baths",
          "area",
          "address",
          "city",
          "photos",
          "features",
        ];
        const first = order.find((key) => nextErrors[key]);
        if (!first) return;
        const el = document.querySelector(`[data-field="${first}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 0);
      return;
    }
    const showAlert = async (type: "success" | "error", title: string, text: string) => {
      const win = window as any;
      if (!win.__sweetAlertPromise) {
        win.__sweetAlertPromise = new Promise<void>((resolve) => {
          if (win.swal) {
            resolve();
            return;
          }
          const script = document.createElement("script");
          script.src = "/admin/vendor/sweetalert/dist/sweetalert.min.js";
          script.onload = () => resolve();
          script.onerror = () => resolve();
          document.head.appendChild(script);
        });
      }
      await win.__sweetAlertPromise;
      if (win.swal) {
        return win.swal({
          title,
          text,
          icon: type,
          button: "Ok",
        });
      }
      alert(`${title}\n${text}`);
      return undefined;
    };
    const confirmPublish = async () => {
      const win = window as any;
      if (!win.__sweetAlertPromise) {
        win.__sweetAlertPromise = new Promise<void>((resolve) => {
          if (win.swal) {
            resolve();
            return;
          }
          const script = document.createElement("script");
          script.src = "/admin/vendor/sweetalert/dist/sweetalert.min.js";
          script.onload = () => resolve();
          script.onerror = () => resolve();
          document.head.appendChild(script);
        });
      }
      await win.__sweetAlertPromise;
      if (win.swal) {
        return win.swal({
          title: "Publicar anúncio?",
          text: "Seu imóvel ficará disponível para os clientes.",
          icon: "warning",
          buttons: ["Cancelar", "Publicar"],
          dangerMode: false,
        });
      }
      return window.confirm("Publicar anúncio?");
    };
    const confirmed = await confirmPublish();
    if (!confirmed) return;
    setPublishing(true);
    try {
      const uploadedUrls = await uploadPhotos();
      const existingUrls = previewUrls.filter((url) => !url.startsWith("blob:"));
      const images = [...existingUrls, ...uploadedUrls];
      const location = [city, council, district].filter(Boolean).join(" • ");
      const details = buildDetails(rooms, baths, area);
      const payload = {
        title,
        propertyType,
        offerType,
        rooms: toNumber(rooms),
        baths: toNumber(baths),
        area: toNumber(area),
        yearBuilt: yearBuilt ? toNumber(yearBuilt) : undefined,
        floor: floor ? toNumber(floor) : undefined,
        isPetFriendly,
        price: toNumber(price),
        location,
        address,
        details,
        latitude: toNumber(latitude),
        longitude: toNumber(longitude),
        condoFee: condoFee ? toNumber(condoFee) : undefined,
        imi: imi ? toNumber(imi) : undefined,
        description,
        features,
        images,
      };
      const response = await fetch("/api/advertiser/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status === 403) {
        const data = await response.json().catch(() => ({}));
        await showAlert(
          "error",
          "Limite atingido",
          data?.error ??
            "Você atingiu o limite do plano gratuito. Faça upgrade para continuar."
        );
        if (data?.redirect) {
          window.setTimeout(() => {
            router.push(data.redirect);
          }, 600);
        }
        return;
      }
      if (!response.ok) {
        setToast({ type: "error", message: "Não foi possível publicar o anúncio." });
        await showAlert("error", "Erro ao publicar", "Não foi possível publicar o anúncio.");
        return;
      }
      setPhotoFiles(new Map());
      setPreviewUrls(images);
      setToast({ type: "success", message: "Anúncio publicado com sucesso." });
      await showAlert("success", "Publicado com sucesso", "O anúncio foi publicado com sucesso.");
      window.setTimeout(() => {
        router.push("/anunciante/imoveis");
      }, 800);
    } catch {
      setToast({ type: "error", message: "Erro ao publicar o anúncio." });
      await showAlert("error", "Erro ao publicar", "Ocorreu um erro ao publicar o anúncio.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="content-wrapper">
      <div className="content-heading">
        <div>
          Cadastrar imóvel
          <small>Crie um anúncio completo com fotos, localização e detalhes.</small>
        </div>
      </div>

      <div className="container-fluid" style={{ maxWidth: 1400 }}>
        <div className="card card-default mb-4">
          <div className="card-header d-flex align-items-center justify-content-between bg-primary text-white">
            <h4 className="m-0">Novo anúncio</h4>
            <span className="badge badge-info">Rascunho</span>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-xl-8">
                <div className="card card-default mb-4">
                  <div className="card-header bg-primary text-white">Informações principais</div>
                  <div className="card-body">
                    <div className="form-group" data-field="title">
                      <label>Título do anúncio</label>
                      <input
                        className="form-control"
                        value={title}
                        readOnly
                        placeholder="Gerado automaticamente a partir dos dados"
                        required
                      />
                      {errors.title ? <small className="text-danger">{errors.title}</small> : null}
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-6">
                        <label>Tipo de imóvel</label>
                        <ReactSelect
                          classNamePrefix="react-select"
                          styles={selectStyles}
                          options={propertyOptions}
                          value={propertyOptions.find((option) => option.value === propertyType) || null}
                          onChange={(option: any) => setPropertyType(option?.value ?? "")}
                          isSearchable
                        />
                      </div>
                      <div className="form-group col-md-6">
                        <label>Tipo de oferta</label>
                        <ReactSelect
                          classNamePrefix="react-select"
                          styles={selectStyles}
                          options={offerOptions}
                          value={offerOptions.find((option) => option.value === offerType) || null}
                          onChange={(option: any) => setOfferType(option?.value ?? "")}
                          isSearchable={false}
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-4" data-field="rooms">
                        <label>Quartos</label>
                      <input
                        className="form-control"
                        value={rooms}
                        onChange={(event) => {
                          setRooms(sanitizeInt(event.target.value, 0, 10));
                          if (errors.rooms) setErrors((prev) => ({ ...prev, rooms: "" }));
                        }}
                        inputMode="numeric"
                        placeholder="0-10"
                        required
                      />
                      {errors.rooms ? <small className="text-danger">{errors.rooms}</small> : null}
                    </div>
                    <div className="form-group col-md-4" data-field="baths">
                      <label>Casas de banho</label>
                      <input
                        className="form-control"
                        value={baths}
                        onChange={(event) => {
                          setBaths(sanitizeInt(event.target.value, 0, 10));
                          if (errors.baths) setErrors((prev) => ({ ...prev, baths: "" }));
                        }}
                        inputMode="numeric"
                        placeholder="0-10"
                        required
                      />
                      {errors.baths ? <small className="text-danger">{errors.baths}</small> : null}
                    </div>
                    <div className="form-group col-md-4" data-field="area">
                      <label>Área (m²)</label>
                      <input
                        className="form-control"
                        value={area}
                        onChange={(event) => {
                          setArea(sanitizeIntInput(event.target.value));
                          if (errors.area) setErrors((prev) => ({ ...prev, area: "" }));
                        }}
                        onBlur={() => setArea((value) => clampIntValue(value, 10, 20000))}
                        inputMode="numeric"
                        placeholder="ex: 120"
                        required
                      />
                      {errors.area ? <small className="text-danger">{errors.area}</small> : null}
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group col-md-4">
                      <label>Ano</label>
                      <input
                        className="form-control"
                        value={yearBuilt}
                        onChange={(event) => setYearBuilt(sanitizeIntInput(event.target.value))}
                        onBlur={() => setYearBuilt((value) => clampIntValue(value, 1800, 2100))}
                        inputMode="numeric"
                        placeholder="ex: 2015"
                      />
                    </div>
                    <div className="form-group col-md-4">
                      <label>Piso</label>
                      <input
                        className="form-control"
                        value={floor}
                        onChange={(event) => setFloor(sanitizeInt(event.target.value, -5, 60, true))}
                        inputMode="numeric"
                        placeholder="ex: 3"
                      />
                    </div>
                    <div className="form-group col-md-4" data-field="price">
                      <label>Preço</label>
                      <input
                        className="form-control"
                        value={price}
                        onChange={(event) => {
                          setPrice(formatCurrencyInput(event.target.value));
                          if (errors.price) setErrors((prev) => ({ ...prev, price: "" }));
                        }}
                        inputMode="numeric"
                        required
                      />
                      {errors.price ? <small className="text-danger">{errors.price}</small> : null}
                    </div>
                    <div className="form-group col-md-4" data-field="petFriendly">
                      <label>Aceita pets?</label>
                      <select
                        className="form-control"
                        value={isPetFriendly ? "true" : "false"}
                        onChange={(event) => setIsPetFriendly(event.target.value === "true")}
                      >
                        <option value="false">Não</option>
                        <option value="true">Sim</option>
                      </select>
                    </div>
                    </div>
                  </div>
                </div>

                <div className="card card-default mb-4">
                  <div className="card-header bg-primary text-white">Localização</div>
                  <div className="card-body">
                    <div className="form-row">
                      <div className="form-group col-md-12" data-field="address">
                        <label>Morada</label>
                        <div className="input-group">
                          <input
                            className="form-control"
                            value={address}
                            onChange={(event) => {
                              setAddress(event.target.value);
                              if (errors.address) setErrors((prev) => ({ ...prev, address: "" }));
                            }}
                            placeholder="Ex: Rua Vitorino Nemésio 90, Porto"
                            required
                          />
                          <div className="input-group-append">
                            <button
                              className="btn btn-primary"
                              type="button"
                              onClick={handleGeocode}
                              disabled={geocodeLoading}
                            >
                              {geocodeLoading ? "Buscando..." : "Buscar"}
                            </button>
                          </div>
                        </div>
                        {errors.address ? <small className="text-danger">{errors.address}</small> : null}
                      </div>
                    </div>
                    {geocodeError ? <small className="text-danger d-block mb-3">{geocodeError}</small> : null}
                    <div className="form-group">
                      <label>Mapa</label>
                      {latitude && longitude ? (
                        <>
                          <div className="border rounded position-relative" style={{ height: 320, overflow: "hidden" }}>
                            <LeafletMapClient
                              className="w-100"
                              center={[mapCenter[1], mapCenter[0]]}
                              zoom={14}
                              showMarker
                              markerColor="#0ea5e9"
                              markers={pois.map((poi, index) => ({
                                id: `${poi.type}-${poi.name}-${index}`,
                                coordinates: [poi.lng, poi.lat],
                                label: poi.type,
                              }))}
                              onMapClick={handleMapClick}
                            />
                            {geocodeLoading || poisLoading ? (
                              <div
                                className="position-absolute d-flex align-items-center justify-content-center"
                                style={{ inset: 0, background: "rgba(255, 255, 255, 0.75)", zIndex: 5 }}
                              >
                                <div className="ball-triangle-path text-primary">
                                  <div></div>
                                  <div></div>
                                  <div></div>
                                </div>
                              </div>
                            ) : null}
                          </div>
                          <small className="text-muted">Clique no mapa para posicionar o marcador.</small>
                          {poiNearestByCategory.length ? (
                            <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
                              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                                POI mais próximo por categoria
                              </div>
                              <div className="mt-2 grid gap-2 text-xs text-slate-700 md:grid-cols-2">
                                {poiNearestByCategory.map((poi) => (
                                  <div key={`${poi.type}-${poi.name}`} className="d-flex flex-column">
                                    <span className="font-weight-bold text-slate-900">{poi.name}</span>
                                    <span className="text-slate-500">
                                      {poi.type} · {formatMeters(poi.distance)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}
                          {poiSummary ? (
                            <div className="mt-3 rounded-lg border border-sky-100 bg-sky-50/70 p-3 text-xs text-sky-900">
                              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600">
                                POI Summary (debug)
                              </div>
                              <pre className="mt-2 whitespace-pre-wrap">
                                {JSON.stringify(poiSummary, null, 2)}
                              </pre>
                            </div>
                          ) : null}
                          <div className="mt-3 d-flex align-items-center justify-content-between">
                            <span className="font-weight-bold">Pontos de interesse</span>
                            <button
                              type="button"
                              className="btn btn-link p-0"
                              onClick={() => setShowPoisModal(true)}
                              disabled={!pois.length && !poisLoading}
                            >
                              {poisLoading ? "A carregar..." : pois.length ? `Ver ${pois.length} pontos` : "Sem dados"}
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="border rounded d-flex flex-column align-items-center justify-content-center text-muted" style={{ height: 320 }}>
                          <div className="mb-2">Busque a morada para mostrar o mapa.</div>
                          {geocodeLoading ? (
                            <div className="ball-triangle-path text-primary">
                              <div></div>
                              <div></div>
                              <div></div>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                    <div className="form-row">
                      <div className="form-group col-md-6" data-field="city">
                        <label>Cidade</label>
                        <input
                          className="form-control"
                          value={city}
                          onChange={(event) => {
                            setCity(event.target.value);
                            if (errors.city) setErrors((prev) => ({ ...prev, city: "" }));
                          }}
                          required
                        />
                        {errors.city ? <small className="text-danger">{errors.city}</small> : null}
                      </div>
                      <div className="form-group col-md-6">
                        <label>Concelho</label>
                        <input
                          className="form-control"
                          value={council}
                          onChange={(event) => setCouncil(event.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group col-md-6">
                        <label>Latitude</label>
                      <input
                        className="form-control"
                        value={latitude}
                        onChange={(event) => setLatitude(sanitizeDecimal(event.target.value))}
                        inputMode="decimal"
                      />
                      </div>
                      <div className="form-group col-md-6">
                        <label>Longitude</label>
                      <input
                        className="form-control"
                        value={longitude}
                        onChange={(event) => setLongitude(sanitizeDecimal(event.target.value))}
                        inputMode="decimal"
                      />
        </div>
      </div>
    </div>
    {showPoisModal ? (
      <div className="modal d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg" role="document">
          <div className="modal-content">
            <div className="modal-header bg-primary text-white">
              <h5 className="modal-title">Pontos de interesse</h5>
              <button
                type="button"
                className="close text-white"
                aria-label="Close"
                onClick={() => setShowPoisModal(false)}
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <div className="modal-body">
              {poisLoading ? (
                <div className="d-flex align-items-center justify-content-center py-4">
                  <div className="ball-triangle-path text-primary">
                    <div></div>
                    <div></div>
                    <div></div>
                  </div>
                </div>
              ) : pois.length ? (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead>
                      <tr>
                        <th>Tipo</th>
                        <th>Nome</th>
                        <th>Distância</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pois.map((poi, index) => (
                        <tr key={`${poi.name}-${index}`}>
                          <td>
                            <span className="mr-2 text-primary">
                              <em className={`fa ${getPoiIcon(poi.type)}`} />
                            </span>
                            {poi.type}
                          </td>
                          <td>{poi.name}</td>
                          <td className="text-muted">{formatDistance(poi.distance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-muted">Nenhum ponto de interesse encontrado.</div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowPoisModal(false)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      </div>
    ) : null}
                </div>

                <div className="card card-default mb-4">
                  <div className="card-header bg-primary text-white">Descrição</div>
                  <div className="card-body">
                    <div className="form-group">
                      <label>Descrição do imóvel</label>
                      <textarea
                        className="form-control"
                        rows={6}
                        value={description}
                        readOnly
                        placeholder="Gerado automaticamente a partir dos dados"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-xl-4">
                <div className="card card-default mb-4" data-field="photos">
                  <div className="card-header bg-primary text-white">Fotos</div>
                  <div className="card-body">
                    <label className="w-100">
                      <div
                        className="border rounded d-flex flex-column align-items-center justify-content-center p-4 text-muted"
                        style={{ minHeight: 200, background: "#f8f9fa", cursor: "pointer", position: "relative" }}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={handleDrop}
                      >
                        <strong className="mb-2">Arraste as imagens aqui</strong>
                        <span>ou clique para selecionar</span>
                        <small className="mt-2">JPG, PNG ou WebP (até 20)</small>
                      <input
                        key={inputVersion}
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(event) => addFiles(event.target.files)}
                        required
                        style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }}
                      />
                      </div>
                    </label>
                    {previewUrls.length ? (
                      <div className="mt-3" style={{ maxHeight: 240, overflowY: "auto" }}>
                        <div className="row">
                        {previewUrls.map((url) => (
                          <div key={url} className="col-6 mb-3">
                            <div className="position-relative">
                              <div style={{ height: 140, background: "#f1f3f5" }} className="rounded overflow-hidden">
                                <img
                                  src={url}
                                  alt="Preview"
                                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                />
                              </div>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm rounded-circle position-absolute"
                                style={{ top: 6, right: 6 }}
                                aria-label="Remover imagem"
                                onClick={() => removePhoto(url)}
                              >
                                <em className="fa fa-times" />
                              </button>
                            </div>
                          </div>
                        ))}
                        </div>
                      </div>
                    ) : null}
                    {errors.photos ? <small className="text-danger d-block mt-2">{errors.photos}</small> : null}
                    {uploadingPhotos ? (
                      <small className="text-muted d-block mt-2">
                        Enviando fotos...
                      </small>
                    ) : null}
                    {gptSignalsPreview ? (
                      <pre
                        className="bg-light border rounded p-2 small mt-2"
                        style={{ maxHeight: 180, overflow: "auto" }}
                      >
                        {JSON.stringify(gptSignalsPreview, null, 2)}
                      </pre>
                    ) : (
                      <small className="text-muted d-block mt-2">
                        Sinais GPT: disponíveis após publicação.
                      </small>
                    )}
                  </div>
                </div>

                <div className="card card-default mb-4">
                  <div className="card-header bg-primary text-white">Custos e taxas</div>
                  <div className="card-body">
                    <div className="form-group">
                      <label>Condomínio</label>
                      <input
                        className="form-control"
                        value={condoFee}
                        onChange={(event) => setCondoFee(formatCurrencyInput(event.target.value))}
                        inputMode="numeric"
                        placeholder="ex: 120"
                      />
                    </div>
                    <div className="form-group">
                      <label>IMI</label>
                      <input
                        className="form-control"
                        value={imi}
                        onChange={(event) => setImi(formatCurrencyInput(event.target.value))}
                        inputMode="numeric"
                        placeholder="ex: 250"
                      />
                    </div>
                  </div>
                </div>

                <div className="card card-default mb-4" data-field="features">
                  <div className="card-header bg-primary text-white">Diferenciais</div>
                  <div className="card-body">
                    {["Varanda", "Elevador", "Garagem", "Piscina", "Mobilado", "Vista mar"].map((item) => (
                      <div className="custom-control custom-checkbox" key={item}>
                        <input
                          className="custom-control-input"
                          id={`feature-${item}`}
                          type="checkbox"
                          checked={features.includes(item)}
                          onChange={() => toggleFeature(item)}
                        />
                        <label className="custom-control-label" htmlFor={`feature-${item}`}>
                          {item}
                        </label>
                      </div>
                    ))}
                    {errors.features ? (
                      <small className="text-danger d-block mt-2">{errors.features}</small>
                    ) : null}
                  </div>
                </div>

                <div className="card card-default">
                  <div className="card-body">
                    <button className="btn btn-primary btn-block" type="button" onClick={handleSave} disabled={saving}>
                      Guardar rascunho
                    </button>
                    <button className="btn btn-success btn-block" type="button" onClick={handlePublish} disabled={publishing}>
                      Publicar anúncio
                    </button>
                    <button className="btn btn-outline-secondary btn-block" type="button" onClick={() => setShowPreview(true)}>
                      Pré-visualizar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {showPreview ? (
        <>
          <div className="modal d-block" role="dialog">
            <div className="modal-dialog modal-lg" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Pré-visualização do anúncio</h5>
                  <button type="button" className="close" onClick={() => setShowPreview(false)}>
                    <span>&times;</span>
                  </button>
                </div>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Título</div>
                        <div className="h5 mb-0">{title || "Sem título"}</div>
                        <div className="text-muted">
                          {propertyType} · {offerType}
                        </div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Preço</div>
                        <div className="h5 mb-0">{price || "—"}</div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Localização</div>
                        <div>{address || "—"}</div>
                        <div className="text-muted">
                          {[city, council, district].filter(Boolean).join(" • ") || "—"}
                        </div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Detalhes</div>
                        <div>
                          {rooms || "0"} quartos · {baths || "0"} banhos · {area || "0"} m²
                        </div>
                        <div className="text-muted">
                          {yearBuilt ? `Ano ${yearBuilt}` : "Ano —"} · {floor ? `Piso ${floor}` : "Piso —"}
                        </div>
                      </div>
                      <div className="mb-3">
                        <div className="text-muted text-uppercase small">Descrição</div>
                        <div className="text-muted">{description || "Sem descrição"}</div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="text-muted text-uppercase small mb-2">Fotos</div>
                      {previewUrls.length ? (
                        <div className="row">
                          {previewUrls.slice(0, 4).map((url) => (
                            <div key={url} className="col-6 mb-3">
                              <div style={{ height: 120 }} className="rounded overflow-hidden bg-light">
                                <img
                                  src={url}
                                  alt="Foto"
                                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-muted">Sem fotos adicionadas.</div>
                      )}
                      {features.length ? (
                        <div className="mt-3">
                          <div className="text-muted text-uppercase small mb-2">Diferenciais</div>
                          <div className="d-flex flex-wrap gap-2">
                            {features.map((feature) => (
                              <span key={feature} className="badge badge-info mr-2 mb-2">
                                {feature}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowPreview(false)}>
                    Fechar
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handlePublish} disabled={publishing}>
                    Publicar agora
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show" />
        </>
      ) : null}
      {toast ? (
        <div
          className={`toast show position-fixed`}
          style={{ right: 24, bottom: 24, zIndex: 1080 }}
          role="alert"
        >
          <div
            className={`toast-header ${
              toast.type === "success" ? "bg-success text-white" : "bg-danger text-white"
            }`}
          >
            <strong className="mr-auto">
              {toast.type === "success" ? "Sucesso" : "Erro"}
            </strong>
            <button
              type="button"
              className="ml-2 mb-1 close text-white"
              onClick={() => setToast(null)}
            >
              <span>&times;</span>
            </button>
          </div>
          <div className="toast-body">{toast.message}</div>
        </div>
      ) : null}
    </div>
  );
}
