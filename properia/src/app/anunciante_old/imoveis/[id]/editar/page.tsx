"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Trash2, XCircle } from "lucide-react";
import { AdminBreadcrumb } from "@/components/advertiser/AdminBreadcrumb";

import { Button } from "@/components/ui/button";
import { MapboxMap } from "@/components/map/MapboxMap";

const steps = ["Básico", "Detalhes", "Tags e características", "Localização", "Imagens"];

const listingBadges = [
  {
    title: "Exterior / Lazer",
    items: [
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
      "Vista panoramica",
      "Vista mar",
      "Vista rio",
      "Vista cidade",
      "Vista serra",
      "Vista jardim",
    ],
  },
  {
    title: "Conforto / Climatização",
    items: [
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
      "Máquina de lavar loiça",
      "Máquina de lavar roupa",
      "Frigorífico",
      "Despensa",
    ],
  },
  {
    title: "Mobilado",
    items: [
      "Mobilado",
      "Semi-mobilado",
      "Não mobilado",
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
    title: "Prédio / Condomínio",
    items: [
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
    ],
  },
  {
    title: "Estado do imóvel",
    items: [
      "Novo",
      "Em construção",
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
    title: "Eficiência energética / Sustentabilidade",
    items: [
      "Certificado energético A+",
      "Certificado energético A",
      "Certificado energético B",
      "Certificado energético C",
      "Painéis solares",
      "Energia solar térmica",
      "Bomba de calor",
      "Pré-instalação de paineis solares",
      "Eficiência energética elevada",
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
      "Não aceita animais",
      "Aceita fumadores",
      "Não aceita fumadores",
      "Despesas incluídas",
      "Despesas não incluidas",
      "Contrato mínimo",
      "Disponível imediatamente",
      "Arrendamento de longa duração",
      "Arrendamento temporário",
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

type Toast = {
  message: string;
  type: "success" | "error";
};

type ListingPayload = {
  title: string;
  location: string;
  address: string;
  city: string;
  council: string;
  district: string;
  price: string;
  propertyType: string;
  offerType: string;
  rooms: string;
  baths: string;
  area: string;
  yearBuilt: string;
  condoFee: string;
  imi: string;
  energy: string;
  description: string;
  tags: string[];
  features: string[];
  latitude: string;
  longitude: string;
  images: string[];
};

const emptyPayload: ListingPayload = {
  title: "",
  location: "",
  address: "",
  city: "",
  council: "",
  district: "",
  price: "",
  propertyType: "",
  offerType: "Arrendamento",
  rooms: "2",
  baths: "1",
  area: "80",
  yearBuilt: "",
  condoFee: "",
  imi: "",
  energy: "B",
  description: "",
  tags: [],
  features: [],
  latitude: "",
  longitude: "",
  images: [],
};

const formatNumberInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("pt-PT");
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

const normalizeEmbeddingItem = (value: string) =>
  value.replace(/\s+/g, " ").replace(/[.]+/g, ".").trim();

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

const parseLocationParts = (value: string) => {
  const raw = value ?? "";
  if (!raw.trim()) return { city: "", council: "", district: "" };
  const parts = raw.split("•").map((item) => item.trim()).filter(Boolean);
  if (parts.length >= 3) {
    return { city: parts[0], council: parts[1], district: parts[2] };
  }
  if (parts.length === 2) {
    return { city: parts[0], council: parts[1], district: "" };
  }
  return { city: raw.trim(), council: "", district: "" };
};

export default function AdvertiserEditListingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [payload, setPayload] = useState<ListingPayload>(emptyPayload);
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isUploading, setIsUploading] = useState(false);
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const progress = useMemo(() => {
    return Math.round(((stepIndex + 1) / steps.length) * 100);
  }, [stepIndex]);

  const formattedLocation = useMemo(() => {
    const composed = [payload.city, payload.council, payload.district]
      .filter(Boolean)
      .join(" • ");
    return composed || payload.location;
  }, [payload.city, payload.council, payload.district, payload.location]);

  const normalizeTitle = (value: string, max = 70) => {
    const normalized = value.replace(/\s+/g, " ").trim();
    if (normalized.length <= max) return normalized;
    return `${normalized.slice(0, Math.max(0, max - 3))}...`;
  };

  const captionSummary = useMemo(() => {
    const captions = Object.values(imageCaptions)
      .filter((caption) => caption.status === "done" && caption.text?.trim())
      .map((caption) => caption.text?.trim() || "");
    if (!captions.length) return "";
    return Array.from(new Set(captions)).join(" • ");
  }, [imageCaptions]);

  const titleSuggestions = useMemo(() => {
    const aiSuggestions = Object.values(imageCaptions)
      .flatMap((caption) => caption.titleSuggestions ?? [])
      .map((item) => item.trim())
      .filter(Boolean);
    const captions = Object.values(imageCaptions)
      .filter((caption) => caption.status === "done")
      .map((caption) => caption.text?.trim() || "")
      .filter(Boolean);
    const features = Object.values(imageCaptions)
      .flatMap((caption) => caption.features ?? [])
      .map((feature) => feature.trim())
      .filter(Boolean);
    const uniqueFeatures = Array.from(new Set(features)).slice(0, 3);
    const candidates = [
      ...aiSuggestions,
      captionSummary,
      ...captions,
      uniqueFeatures.length ? `Imóvel com ${uniqueFeatures.join(", ")}` : "",
    ]
      .map((item) => normalizeTitle(item))
      .filter(Boolean);
    return Array.from(new Set(candidates)).slice(0, 3);
  }, [captionSummary, imageCaptions]);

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
    const active = new Set(payload.tags.map((tag) => tag.toLowerCase()));
    const unique = terms.filter((term) => {
      const key = term.toLowerCase();
      if (seen.has(key) || active.has(key)) return false;
      seen.add(key);
      return true;
    });
    return unique.slice(0, 8);
  }, [imageCaptions, payload.tags]);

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
    return deduped.map((item) => normalizeEmbeddingItem(item)).join(". ");
  }, [imageInsightItems]);

  const mapCenter = useMemo<[number, number]>(() => {
    const lat = Number(payload.latitude);
    const lng = Number(payload.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return [lng, lat];
    }
    return [-9.142685, 38.736946];
  }, [payload.latitude, payload.longitude]);

  const showToast = (nextToast: Toast) => {
    setToast(nextToast);
    setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => {
    const load = async () => {
      const listingId = Array.isArray(params?.id) ? params.id[0] : params?.id;
      if (!listingId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const response = await fetch(
          `/api/advertiser/listings/${listingId}`,
          { cache: "no-store" }
        );
        if (!response.ok) throw new Error("fetch failed");
        const data = (await response.json()) as { listing: any };
        const listing = data.listing;
        if (!listing) throw new Error("missing listing");
        const locationParts = parseLocationParts(listing.location ?? "");
        setPayload({
          title: listing.title ?? "",
          location: listing.location ?? "",
          address: listing.address ?? "",
          city: locationParts.city,
          council: locationParts.council,
          district: locationParts.district,
          price: formatNumberInput(String(listing.price ?? "")),
          offerType: listing.offerType ?? "Arrendamento",
          propertyType: listing.propertyType ?? "",
          rooms: String(listing.rooms ?? ""),
          baths: String(listing.baths ?? ""),
          area: String(listing.area ?? ""),
          yearBuilt: listing.yearBuilt ? String(listing.yearBuilt) : "",
          condoFee: listing.condoFee ? String(listing.condoFee) : "",
          imi: listing.imi ? String(listing.imi) : "",
          energy: listing.energy ?? "B",
          description: listing.description ?? "",
          tags: Array.isArray(listing.tags) ? listing.tags : [],
          features: Array.isArray(listing.features) ? listing.features : [],
          latitude: String(listing.latitude ?? ""),
          longitude: String(listing.longitude ?? ""),
          images: listing.images?.length ? listing.images : [],
        });
      } catch {
        showToast({
          type: "error",
          message: "Não foi possível carregar o imóvel.",
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [params?.id]);

  const validateStep = () => {
    if (stepIndex === 0) {
      return Boolean(
        payload.title &&
          payload.price &&
          payload.offerType &&
          payload.propertyType &&
          payload.rooms &&
          payload.baths &&
          payload.area
      );
    }
    if (stepIndex === 1) {
      return Boolean(payload.description);
    }
    if (stepIndex === 2) {
      return true;
    }
    if (stepIndex === 3) {
      return Boolean(payload.address && payload.city && payload.latitude && payload.longitude);
    }
    if (stepIndex === 4) {
      return Boolean(payload.images.filter(Boolean).length > 0);
    }
    return true;
  };

  const updatePayload = (key: keyof ListingPayload, value: string) => {
    setPayload((current) => ({ ...current, [key]: value }));
  };

  const removeImage = (index: number) =>
    setPayload((current) => {
      const url = current.images[index];
      if (url) {
        setImageCaptions((prev) => {
          const next = { ...prev };
          delete next[url];
          return next;
        });
      }
      return {
        ...current,
        images: current.images.filter((_, idx) => idx !== index),
      };
    });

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
          message: "Não foi possível enviar as fotos.",
        });
        return;
      }
      const data = (await response.json()) as { urls: string[] };
      setPayload((current) => ({
        ...current,
        images: Array.from(new Set([...current.images, ...data.urls])),
      }));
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

  const handleMapClick = (payloadUpdate: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
    council?: string;
    district?: string;
  }) => {
    updatePayload("latitude", payloadUpdate.lat.toFixed(6));
    updatePayload("longitude", payloadUpdate.lng.toFixed(6));
    if (payloadUpdate.address) updatePayload("address", payloadUpdate.address);
    if (payloadUpdate.city) updatePayload("city", payloadUpdate.city);
    if (payloadUpdate.council) updatePayload("council", payloadUpdate.council);
    if (payloadUpdate.district) updatePayload("district", payloadUpdate.district);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (!validateStep()) {
      showToast({
        type: "error",
        message: "Preencha todos os campos obrigatórios.",
      });
      return;
    }

    setSaving(true);

    const resolvedLocation =
      [payload.city, payload.council, payload.district].filter(Boolean).join(" • ") ||
      payload.location ||
      payload.city ||
      "Localização";

    const body = {
      ...payload,
      location: resolvedLocation,
      price: Number(payload.price.replace(/\D/g, "")),
      rooms: Number(payload.rooms),
      baths: Number(payload.baths),
      area: Number(payload.area),
      offerType: payload.offerType,
      propertyType: payload.propertyType || null,
      yearBuilt: payload.yearBuilt ? Number(payload.yearBuilt) : null,
      condoFee: payload.condoFee ? Number(payload.condoFee) : null,
      imi: payload.imi ? Number(payload.imi) : null,
      tags: payload.propertyType
        ? Array.from(new Set([payload.propertyType, ...payload.tags]))
        : payload.tags,
      features: payload.features,
      images: payload.images.filter(Boolean),
      latitude: Number(payload.latitude),
      longitude: Number(payload.longitude),
      aiEmbeddingText,
    };

    try {
      const listingId = Array.isArray(params?.id) ? params.id[0] : params?.id;
      if (!listingId) {
        showToast({
          type: "error",
          message: "Imóvel inválido.",
        });
        return;
      }
      const response = await fetch(`/api/advertiser/listings/${listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error("update failed");
      showToast({ type: "success", message: "Imóvel atualizado." });
    } catch {
      showToast({
        type: "error",
        message: "Não foi possível atualizar o imóvel.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <AdminBreadcrumb label="Editar imóvel" />
      <section className="surface-card animate-float-in p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3 text-sm text-zinc-500">
              <span>Passo {stepIndex + 1}</span>
              <span>/</span>
              <span>{steps[stepIndex]}</span>
            </div>
          </div>
          <div className="mt-4 h-2 w-full rounded-full bg-sky-100">
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        {loading ? (
          <section className="surface-card animate-float-in p-6 text-sm text-zinc-600">
            A carregar imóvel...
          </section>
        ) : (
          <form
            id="listing-edit-form"
            className="grid gap-6 lg:grid-cols-[1.6fr_0.8fr]"
            onSubmit={handleSubmit}
          >
            <section className="surface-card animate-float-in p-6 lg:col-span-2">
              <div className="flex flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                <h3 className="text-lg font-semibold">Navegação</h3>
                  <p className="text-sm text-zinc-600">
                    Revise os campos antes de salvar.
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => setStepIndex((prev) => Math.max(prev - 1, 0))}
                    disabled={stepIndex === 0}
                  >
                    Voltar
                  </Button>
                  {stepIndex < steps.length - 1 ? (
                    <Button
                      type="button"
                      className="rounded-full"
                      onClick={() =>
                        validateStep()
                          ? setStepIndex((prev) =>
                              Math.min(prev + 1, steps.length - 1)
                            )
                          : showToast({
                              type: "error",
                              message: "Preencha todos os campos obrigatórios.",
                            })
                      }
                    >
                      Continuar
                    </Button>
                  ) : (
                    <Button
                      className="rounded-full"
                      disabled={saving}
                      type="submit"
                      form="listing-edit-form"
                    >
                      {saving ? "A guardar..." : "Guardar alterações"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => router.back()}
                  >
                    Voltar ao anúncio
                  </Button>
                </div>
              </div>
            </section>

            <section className="surface-card animate-float-in p-6">
              {stepIndex === 0 ? (
                <div className="flex flex-col gap-4 text-sm">
                  <h2 className="text-lg font-semibold">Informações básicas</h2>
                <label className="flex flex-col gap-2">
                  Título do anúncio
                  <input
                    className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                    value={payload.title}
                    onChange={(event) =>
                      updatePayload("title", event.target.value)
                    }
                    required
                  />
                  {titleSuggestions.length ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-sky-700">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-500">
                        Sugestões
                      </span>
                      {titleSuggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 font-semibold text-sky-700 hover:border-sky-200"
                          onClick={() => updatePayload("title", suggestion)}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </label>
                  <div className="grid gap-3 md:grid-cols-4">
                    <label className="flex flex-col gap-2">
                      Preço (EUR)
                      <input
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.price}
                        onChange={(event) =>
                          updatePayload(
                            "price",
                            formatNumberInput(event.target.value)
                          )
                        }
                        required
                        inputMode="numeric"
                      />
                    </label>
                    <label className="flex flex-col gap-2">
                      Negócio
                      <select
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.offerType}
                        onChange={(event) =>
                          updatePayload("offerType", event.target.value)
                        }
                        required
                      >
                        <option value="Arrendamento">Arrendamento</option>
                        <option value="Venda">Venda</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-2 md:col-span-2">
                      Tipo de imóvel
                      <select
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.propertyType}
                        onChange={(event) =>
                          updatePayload("propertyType", event.target.value)
                        }
                        required
                      >
                        <option value="">Selecione</option>
                        {propertyTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-2">
                      Quartos
                      <select
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.rooms}
                        onChange={(event) =>
                          updatePayload("rooms", event.target.value)
                        }
                        required
                      >
                        {Array.from({ length: 11 }, (_, index) => (
                          <option key={index} value={String(index)}>
                            {index}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-2">
                      Casas de banho
                      <select
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.baths}
                        onChange={(event) =>
                          updatePayload("baths", event.target.value)
                        }
                        required
                      >
                        {Array.from({ length: 11 }, (_, index) => (
                          <option key={index} value={String(index)}>
                            {index}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="flex flex-col gap-2">
                    Área (m²)
                    <input
                      className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                      value={payload.area}
                      onChange={(event) =>
                        updatePayload("area", event.target.value)
                      }
                      required
                      inputMode="numeric"
                    />
                  </label>
                </div>
              ) : null}

              {stepIndex === 1 ? (
                <div className="flex flex-col gap-4 text-sm">
                  <h2 className="text-lg font-semibold">Detalhes do imóvel</h2>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex flex-col gap-2">
                      Ano de construcao
                      <input
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.yearBuilt}
                        onChange={(event) =>
                          updatePayload("yearBuilt", event.target.value)
                        }
                        inputMode="numeric"
                      />
                    </label>
                    <label className="flex flex-col gap-2">
                      Classe energetica
                      <input
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.energy}
                        onChange={(event) =>
                          updatePayload("energy", event.target.value)
                        }
                      />
                    </label>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex flex-col gap-2">
                      Condominio (EUR)
                      <input
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.condoFee}
                        onChange={(event) =>
                          updatePayload("condoFee", event.target.value)
                        }
                        inputMode="numeric"
                      />
                    </label>
                    <label className="flex flex-col gap-2">
                      IMI (EUR)
                      <input
                        className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                        value={payload.imi}
                        onChange={(event) =>
                          updatePayload("imi", event.target.value)
                        }
                        inputMode="numeric"
                      />
                    </label>
                  </div>
                <label className="flex flex-col gap-2">
                  Descricao
                  <textarea
                    className="min-h-[160px] rounded-2xl border border-sky-100 bg-white px-4 py-3 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                    value={payload.description}
                    onChange={(event) =>
                      updatePayload("description", event.target.value)
                    }
                    required
                  />
                  {descriptionSuggestions.length ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-sky-700">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-500">
                        Sugestões
                      </span>
                      {descriptionSuggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 font-semibold text-sky-700 hover:border-sky-200"
                          onClick={() => updatePayload("description", suggestion)}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </label>
              </div>
            ) : null}

            {stepIndex === 2 ? (
              <div className="flex flex-col gap-6 text-sm">
                <div>
                  <h2 className="text-lg font-semibold">Tags do imóvel</h2>
                  <p className="mt-2 text-sm text-zinc-600">
                    Selecione os destaques que vão aparecer no anúncio.
                  </p>
                </div>
                {semanticSuggestions.length ? (
                  <div className="rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-xs text-sky-700">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-600">
                      Sugestões IA para busca
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {semanticSuggestions.map((term) => (
                        <button
                          key={term}
                          type="button"
                          className="rounded-full border border-sky-100 bg-white px-3 py-1 text-xs font-semibold text-sky-700 hover:border-sky-200"
                          onClick={() =>
                            setPayload((current) => ({
                              ...current,
                              tags: current.tags.includes(term)
                                ? current.tags
                                : [...current.tags, term],
                            }))
                          }
                        >
                          + {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="grid gap-6">
                  {listingBadges.map((group) => (
                    <div key={`tags-${group.title}`}>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
                        {group.title}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {group.items.map((item) => {
                          const active = payload.tags.includes(item);
                          return (
                            <button
                              key={`tag-${item}`}
                              type="button"
                              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                                active
                                  ? "border-sky-500 bg-sky-500 text-white"
                                  : "border-zinc-200 bg-white text-zinc-600"
                              }`}
                              onClick={() =>
                                toggleBadge(payload.tags, item, (next) =>
                                  setPayload((current) => ({
                                    ...current,
                                    tags: next,
                                  }))
                                )
                              }
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid gap-6">
                  {listingBadges.map((group) => (
                    <div key={`features-${group.title}`}>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
                        {group.title}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {group.items.map((item) => {
                          const active = payload.features.includes(item);
                          return (
                            <button
                              key={`feature-${item}`}
                              type="button"
                              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                                active
                                  ? "border-sky-500 bg-sky-500 text-white"
                                  : "border-zinc-200 bg-white text-zinc-600"
                              }`}
                              onClick={() =>
                                toggleBadge(payload.features, item, (next) =>
                                  setPayload((current) => ({
                                    ...current,
                                    features: next,
                                  }))
                                )
                              }
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {stepIndex === 3 ? (
              <div className="flex flex-col gap-4 text-sm">
                <div>
                  <h2 className="text-lg font-semibold">Localização do imóvel</h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    Clique no mapa para pinçar o endereço e preencher os campos.
                  </p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-sky-100">
                  <MapboxMap
                    className="h-[360px] w-full"
                    center={mapCenter}
                    zoom={14}
                    showMarker
                    markerColor="#0ea5e9"
                    onMapClick={handleMapClick}
                  />
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-2">
                    Morada
                    <input
                      className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                      value={payload.address}
                      onChange={(event) =>
                        updatePayload("address", event.target.value)
                      }
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Cidade
                    <input
                      className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                      value={payload.city}
                      onChange={(event) =>
                        updatePayload("city", event.target.value)
                      }
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Concelho
                    <input
                      className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                      value={payload.council}
                      onChange={(event) =>
                        updatePayload("council", event.target.value)
                      }
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Distrito
                    <input
                      className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                      value={payload.district}
                      onChange={(event) =>
                        updatePayload("district", event.target.value)
                      }
                    />
                  </label>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-2">
                    Latitude
                    <input
                      className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                      value={payload.latitude}
                      onChange={(event) =>
                        updatePayload("latitude", event.target.value)
                      }
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Longitude
                    <input
                      className="h-11 rounded-2xl border border-sky-100 bg-white px-4 text-sm shadow-sm transition focus:border-sky-300 focus:outline-none"
                      value={payload.longitude}
                      onChange={(event) =>
                        updatePayload("longitude", event.target.value)
                      }
                      required
                    />
                  </label>
                </div>
              </div>
            ) : null}

            {stepIndex === 4 ? (
              <div className="flex flex-col gap-4 text-sm">
                <h2 className="text-lg font-semibold">Imagens do imóvel</h2>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold">Upload de fotos</h3>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      {isUploading ? "Enviando..." : "Adicionar fotos"}
                    </Button>
                  </div>
                  <input
                    ref={fileInputRef}
                    className="hidden"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(event) => handleImageUpload(event.target.files)}
                  />
                  {payload.images.length ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {payload.images.map((image, index) => (
                        <div
                          key={`${image}-${index}`}
                          className="rounded-2xl border border-sky-100 bg-white p-2"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={image}
                              alt={`Foto ${index + 1}`}
                              className="h-16 w-20 rounded-xl object-cover"
                            />
                            <div className="min-w-0 flex-1 text-xs text-zinc-600">
                              <p className="truncate" title={image}>
                                {formatImageName(image)}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              className="rounded-full px-3"
                              onClick={() => removeImage(index)}
                              aria-label="Remover imagem"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          {imageCaptions[image]?.status === "loading" ? (
                            <div className="mt-2 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-[11px] text-sky-700">
                              A analisar imagem...
                            </div>
                          ) : imageCaptions[image]?.status === "done" ? (
                            <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-700">
                              <span className="mr-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
                                Descricao IA
                              </span>
                              {imageCaptions[image]?.text || "Sem descricao."}
                              <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-emerald-700">
                                {imageCaptions[image]?.confianca ? (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 uppercase tracking-[0.2em]">
                                    {imageCaptions[image]?.confianca}
                                  </span>
                                ) : null}
                                {imageCaptions[image]?.features?.length ? (
                                  imageCaptions[image]?.features?.map((feature) => (
                                    <span
                                      key={`${image}-${feature}`}
                                      className="rounded-full bg-white px-2 py-0.5 text-emerald-700"
                                    >
                                      {feature}
                                    </span>
                                  ))
                                ) : null}
                              </div>
                            </div>
                          ) : imageCaptions[image]?.status === "error" ? (
                            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-[11px] text-rose-600">
                              <span>Falha ao gerar descricao.</span>
                              <button
                                type="button"
                                className="text-[11px] font-semibold text-rose-600"
                                onClick={() => requestCaption(image)}
                              >
                                Tentar novamente
                              </button>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      Nenhuma foto enviada.
                    </p>
                  )}
                </div>
              </div>
            ) : null}
            </section>

            <aside className="surface-card animate-float-in p-6">
              <div className="sticky top-24 flex flex-col gap-6 text-sm">
                <div className="flex flex-col gap-3">
                  <h3 className="text-lg font-semibold">Resumo rapido</h3>
                  <div className="grid gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                        Preço
                      </span>
                      <span className="text-sm font-semibold text-zinc-900">
                        {formatPricePreview(payload.price)}
                      </span>
                    </div>
                    <div className="text-sm text-zinc-600">
                      <p className="font-medium text-zinc-900">
                        {payload.title || "Título do anúncio"}
                      </p>
                      <p>{payload.propertyType || "Tipo de imóvel"}</p>
                      <p>{formattedLocation || "Cidade / concelho / distrito"}</p>
                      <p>{payload.address || "Morada completa"}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <h4 className="text-sm font-semibold text-zinc-900">
                    Checklist obrigatorio
                  </h4>
                  <div className="grid gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-3 text-xs text-zinc-600">
                    <div className="flex items-center gap-2">
                      {payload.title ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Título</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {formattedLocation ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Cidade / concelho / distrito</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.address ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Morada</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.price ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Preço</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.offerType ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Negócio</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.propertyType ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Tipo de imóvel</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.rooms ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Quartos</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.baths ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Casas de banho</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.area ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Área</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.description ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Descricao</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.latitude && payload.longitude ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Latitude e longitude</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {payload.images.filter(Boolean).length ? (
                        <CheckCircle2 className="h-4 w-4 text-sky-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-zinc-300" />
                      )}
                      <span>Fotos</span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </form>
        )}
      {toast ? (
        <div
          className={`fixed right-6 top-6 z-50 rounded-2xl px-4 py-3 text-sm text-white shadow-lg ${
            toast.type === "success" ? "bg-sky-600" : "bg-rose-600"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
