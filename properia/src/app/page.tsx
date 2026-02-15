"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Fraunces, Work_Sans } from "next/font/google";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Car,
  Heart,
  Menu,
  MapPin,
  MessageCircle,
  Mic,
  PawPrint,
  Search,
  Sparkles,
  Sun,
  Train,
  TrendingUp,
} from "lucide-react";

import { ListingThumbCarousel } from "@/components/listings/ListingThumbCarousel";
import { Button } from "@/components/ui/button";
import { ListingsHeader } from "@/components/layout/ListingsHeader";
import { Logo } from "@/components/branding/Logo";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { UserStatus } from "@/components/auth/UserStatus";
import { listings as fallbackListings } from "@/data/listings";
import type { ListingView } from "@/types/listings";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export default function Home() {
  const [promptQuery, setPromptQuery] = useState("");
  const [typingText, setTypingText] = useState("");
  const [typingActive, setTypingActive] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [searchMode, setSearchMode] = useState<"smart" | "traditional">("smart");
  const [traditionalForm, setTraditionalForm] = useState({
    city: "",
    offerType: "",
    propertyType: "",
    minPrice: "",
    maxPrice: "",
    rooms: "",
    baths: "",
    minArea: "",
    maxArea: "",
    floor: "",
    yearBuilt: "",
    energy: "",
    condoFeeMin: "",
    condoFeeMax: "",
    imiMin: "",
    imiMax: "",
    features: "",
    featured: false,
    status: "ACTIVE",
  });
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [dbListings, setDbListings] = useState<ListingView[]>([]);
  const router = useRouter();
  const { t } = useLanguage();
  const [showEmptyTooltip, setShowEmptyTooltip] = useState(false);
  const promptExamples = useMemo(
    () => [
      "T2 no Porto, perto do metro, até € 350.000",
      "Arrendar em Lisboa com varanda e garagem",
      "Moradia com piscina em Braga, até € 600.000",
      "Estúdio no centro de Coimbra, perto da universidade",
    ],
    []
  );

  const listings = dbListings.length
    ? dbListings
    : (fallbackListings as ListingView[]);

  useEffect(() => {
    let active = true;
    const loadListings = async () => {
      try {
        const response = await fetch("/api/listings");
        if (!response.ok) return;
        const data = (await response.json()) as { listings?: ListingView[] };
        if (active && data.listings?.length) {
          setDbListings(data.listings);
        }
      } catch {
        // ignore
      }
    };
    loadListings();
    return () => {
      active = false;
    };
  }, []);

  const suggestedListings = useMemo(() => {
    const source = listings.slice(0, 6);
    const fallbackImages = [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1600&q=80",
      "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1600&q=80",
      "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1600&q=80",
      "https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1600&q=80",
      "https://images.unsplash.com/photo-1527030280862-64139fba04ca?auto=format&fit=crop&w=1600&q=80",
      "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1600&q=80",
    ];
    return source.map((listing, index) => ({
      id: listing.id,
      title: listing.title,
      location: listing.location,
      price: listing.price,
      type: ["T1", "T2", "T3"][index % 3],
      area: [58, 72, 95, 110, 68, 82][index % 6],
      badges: index % 2 === 0 ? ["Novo"] : ["Destaque"],
      image: listing.images?.[0] ?? fallbackImages[index % fallbackImages.length],
    }));
  }, [listings]);

  const sponsoredListings = useMemo(() => {
    return suggestedListings.slice(0, 3).map((listing, index) => ({
      ...listing,
      badges: index === 0 ? ["Novo", "Destaque"] : listing.badges,
    }));
  }, [suggestedListings]);

  const handleSearch = () => {
    const params = new URLSearchParams();
    const query = promptQuery.trim();
    if (!query) {
      setShowEmptyTooltip(true);
      setTimeout(() => setShowEmptyTooltip(false), 2500);
      return;
    }
    params.set("q", query);
    router.push(`/imoveis?${params.toString()}`);
  };

  const handleTraditionalSearch = () => {
    const params = new URLSearchParams();
    params.set("search", "traditional");
    if (traditionalForm.city.trim()) params.set("city", traditionalForm.city.trim());
    if (traditionalForm.offerType) params.set("offerType", traditionalForm.offerType);
    if (traditionalForm.propertyType) params.set("propertyType", traditionalForm.propertyType);
    if (traditionalForm.minPrice) params.set("minPrice", traditionalForm.minPrice.replace(/[^\d]/g, ""));
    if (traditionalForm.maxPrice) params.set("maxPrice", traditionalForm.maxPrice.replace(/[^\d]/g, ""));
    if (traditionalForm.rooms) params.set("rooms", traditionalForm.rooms);
    if (traditionalForm.baths) params.set("baths", traditionalForm.baths);
    if (traditionalForm.minArea) params.set("minArea", traditionalForm.minArea);
    if (traditionalForm.maxArea) params.set("maxArea", traditionalForm.maxArea);
    if (traditionalForm.floor) params.set("floor", traditionalForm.floor);
    if (traditionalForm.yearBuilt) params.set("yearBuilt", traditionalForm.yearBuilt);
    if (traditionalForm.energy) params.set("energy", traditionalForm.energy);
    if (traditionalForm.condoFeeMin) params.set("condoFeeMin", traditionalForm.condoFeeMin.replace(/[^\d]/g, ""));
    if (traditionalForm.condoFeeMax) params.set("condoFeeMax", traditionalForm.condoFeeMax.replace(/[^\d]/g, ""));
    if (traditionalForm.imiMin) params.set("imiMin", traditionalForm.imiMin.replace(/[^\d]/g, ""));
    if (traditionalForm.imiMax) params.set("imiMax", traditionalForm.imiMax.replace(/[^\d]/g, ""));
    if (traditionalForm.features.trim()) params.set("features", traditionalForm.features.trim());
    if (traditionalForm.featured) params.set("featured", "true");
    if (traditionalForm.status) params.set("status", traditionalForm.status);
    router.push(`/imoveis?${params.toString()}`);
  };

  const formatCurrencyInput = (value: string) => {
    const digits = value.replace(/[^\d]/g, "");
    if (!digits) return "";
    return new Intl.NumberFormat("pt-PT").format(Number(digits));
  };

  useEffect(() => {
    if (!typingActive || promptQuery.trim()) {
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
  }, [promptExamples, promptQuery, typingActive]);

  const handleStartRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setShowEmptyTooltip(true);
      setTimeout(() => setShowEmptyTooltip(false), 2500);
      return;
    }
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
        setPromptQuery(transcript);
      }
    };
    recognition.start();
  };

  const [showMobileCta, setShowMobileCta] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowMobileCta(window.scrollY > 240);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const suggestionsRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const baseHeight = window.innerHeight;
    const handleResize = () => {
      const diff = baseHeight - window.innerHeight;
      setKeyboardOpen(diff > 150);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleSuggestionsScroll = (direction: "left" | "right") => {
    const container = suggestionsRef.current;
    if (!container) return;
    const delta = container.clientWidth * 0.95;
    container.scrollBy({
      left: direction === "left" ? -delta : delta,
      behavior: "smooth",
    });
  };


  return (
    <div
      className={`${workSans.className} min-h-screen text-zinc-900`}
      style={{
        background:
          "radial-gradient(circle at top, rgba(250,248,244,1), rgba(242,237,231,1) 45%, rgba(233,227,220,1) 100%)",
      }}
    >
      <ListingsHeader />

      <main className="flex min-h-[95vh] w-full flex-col gap-12 px-0 py-0">
        <section className="relative w-full overflow-hidden border-b border-sky-100 bg-gradient-to-br from-[#e8f1ff] via-white to-[#f5f9ff]">
          <div className="absolute right-4 top-3 z-20 flex md:hidden">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/80 text-sky-700 shadow-sm"
              aria-label="Abrir menu"
              onClick={() => setShowMobileMenu(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
          {/* DO NOT CHANGE: hero background */}
          <div className="absolute inset-0">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage:
                  "url(https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1900&q=80)",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-br from-white/90 via-white/75 to-white/40" />
            <div className="absolute -left-40 top-10 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl" />
            <div className="absolute -right-40 bottom-0 h-80 w-80 rounded-full bg-blue-300/30 blur-3xl" />
          </div>
          <div className="relative mx-auto flex w-full max-w-[1200px] flex-col items-center gap-8 px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-8 lg:pb-24 lg:pt-12">
            <div className="space-y-5">
              {/* DO NOT CHANGE: hero text content */}
              <p className="text-xs font-semibold uppercase tracking-[0.4em] text-sky-700">
                {t("home.heroSubtitle")}
              </p>
              <h1
                className={`${fraunces.className} text-2xl font-semibold leading-tight text-zinc-900 sm:hidden`}
              >
                Encontre seu imóvel
              </h1>
              <h1
                className={`${fraunces.className} hidden text-3xl font-semibold leading-tight text-zinc-900 sm:block sm:text-5xl`}
              >
                {t("home.heroTitle")}
              </h1>
              <p className="mx-auto hidden max-w-2xl text-sm text-zinc-600 sm:block sm:text-base">
                Escreva exatamente o que procura — “T2 no Porto, perto do metro, até 350k”. A ProperIA entende o seu pedido e encontra as melhores opções.
              </p>

              <div className="hidden flex-wrap items-center justify-center gap-2 text-xs text-zinc-500 sm:flex sm:text-sm">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/85 px-4 py-2 text-sky-900 shadow-sm">
                  <Building2 className="h-4 w-4 text-sky-700" />
                  Agende sua visita em segundos
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/85 px-4 py-2 text-sky-900 shadow-sm">
                  <MessageCircle className="h-4 w-4 text-sky-700" />
                  Conversa direta com proprietários
                </span>
              </div>
            </div>

            <div className="w-full max-w-[900px] rounded-[28px] border border-white/80 bg-white/95 p-5 text-left shadow-[0_18px_55px_-35px_rgba(15,23,42,0.35)] sm:p-7">
              {/* DO NOT CHANGE: prompt-first label text */}
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-400 sm:text-xs">
                Diga o que procura. A ProperIA encontra por você.
              </p>
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 sm:text-[11px]">
                <button
                  type="button"
                  className={`rounded-full px-3 py-1 ${searchMode === "smart" ? "bg-sky-100 text-sky-700" : "text-slate-600"}`}
                  onClick={() => setSearchMode("smart")}
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    Busca inteligente
                  </span>
                </button>
                <button
                  type="button"
                  className={`rounded-full px-3 py-1 ${searchMode === "traditional" ? "bg-sky-100 text-sky-700" : "text-slate-600"}`}
                  onClick={() => setSearchMode("traditional")}
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-3.5 w-3.5" />
                    Busca tradicional
                  </span>
                </button>
              </div>
              <div className="mt-4 space-y-4">
                {searchMode === "smart" ? (
                  <div className="rounded-3xl border border-sky-100 bg-white px-4 py-3 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.45)] sm:px-6 sm:py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <div className="relative flex-1">
                          {!promptQuery && typingText ? (
                            <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 pr-12 text-sm font-medium text-zinc-400 sm:text-base">
                              {typingText}
                              <span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-zinc-300" />
                            </div>
                          ) : null}
                          <input
                            type="text"
                            className="h-11 w-full rounded-2xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-900 shadow-sm outline-none transition focus:border-sky-300 focus:ring-2 focus:ring-sky-200 sm:text-base"
                            placeholder=""
                            value={promptQuery}
                            onFocus={() => setTypingActive(false)}
                            onBlur={() => setTypingActive(true)}
                            onChange={(event) => setPromptQuery(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                handleSearch();
                              }
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border shadow-sm ${
                            isRecording
                              ? "border-sky-400 bg-sky-50 text-sky-700"
                              : "border-zinc-200 bg-white text-zinc-500"
                          }`}
                          onClick={handleStartRecording}
                          aria-label="Falar o que procura"
                        >
                          <Mic className="h-4 w-4" />
                        </button>
                        <Button
                          className="h-11 w-11 rounded-2xl bg-sky-700 p-0 text-white shadow-sm hover:bg-sky-800"
                          onClick={handleSearch}
                          aria-label="Buscar"
                        >
                          <Search className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-3xl border border-slate-200 bg-white px-4 py-4 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.35)] sm:px-6">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        <span>Filtros principais</span>
                        <span className="h-px w-10 bg-slate-200" />
                      </div>
                      <div className="grid gap-3 md:grid-cols-[220px_220px_1fr]">
                      <label className="text-xs font-semibold text-zinc-500">
                        Tipo
                        <div className="relative mt-1">
                          <select
                            className="w-full appearance-none rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-200"
                          value={traditionalForm.propertyType}
                          onChange={(event) =>
                            setTraditionalForm((current) => ({
                              ...current,
                              propertyType: event.target.value,
                            }))
                          }
                          >
                            <option value="">Tipo de imóvel</option>
                            <option value="Apartamento">Apartamento</option>
                            <option value="Moradia">Moradia</option>
                            <option value="Estúdio">Estúdio</option>
                            <option value="Loft">Loft</option>
                            <option value="Duplex">Duplex</option>
                            <option value="Penthouse">Penthouse</option>
                          </select>
                          <span className="pointer-events-none absolute right-3 top-2.5 text-zinc-400">▾</span>
                        </div>
                      </label>
                      <label className="text-xs font-semibold text-zinc-500">
                        Oferta
                        <div className="relative mt-1">
                          <select
                            className="w-full appearance-none rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-200"
                          value={traditionalForm.offerType}
                          onChange={(event) =>
                            setTraditionalForm((current) => ({
                              ...current,
                              offerType: event.target.value,
                            }))
                          }
                          >
                            <option value="">Para comprar ou arrendar</option>
                            <option value="Venda">Para comprar</option>
                            <option value="Arrendamento">Para arrendar</option>
                          </select>
                          <span className="pointer-events-none absolute right-3 top-2.5 text-zinc-400">▾</span>
                        </div>
                      </label>
                      <label className="text-xs font-semibold text-zinc-500">
                        Localização
                        <div className="relative mt-1">
                          <input
                            type="text"
                            placeholder="Introduzir localização"
                            className="w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 pl-10 text-sm text-zinc-700 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-200"
                            value={traditionalForm.city}
                            onChange={(event) =>
                              setTraditionalForm((current) => ({
                                ...current,
                                city: event.target.value,
                              }))
                            }
                          />
                          <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                        </div>
                      </label>
                    </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                        <span>Preço e tipologia</span>
                        <span className="h-px w-10 bg-slate-200" />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_220px]">
                      <label className="text-xs font-semibold text-zinc-500">
                        Preço
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="de"
                              className="w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-200"
                              value={traditionalForm.minPrice}
                              onChange={(event) =>
                                setTraditionalForm((current) => ({
                                  ...current,
                                  minPrice: formatCurrencyInput(event.target.value),
                                }))
                              }
                            />
                            <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-zinc-400">
                              €
                            </span>
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="até"
                              className="w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-200"
                              value={traditionalForm.maxPrice}
                              onChange={(event) =>
                                setTraditionalForm((current) => ({
                                  ...current,
                                  maxPrice: formatCurrencyInput(event.target.value),
                                }))
                              }
                            />
                            <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-zinc-400">
                              €
                            </span>
                          </div>
                        </div>
                      </label>
                      <label className="text-xs font-semibold text-zinc-500">
                        Tipologia
                        <div className="relative mt-1">
                          <select
                            className="w-full appearance-none rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700 shadow-sm focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-200"
                          value={traditionalForm.rooms}
                          onChange={(event) =>
                            setTraditionalForm((current) => ({
                              ...current,
                              rooms: event.target.value,
                            }))
                          }
                          >
                            <option value="">Qualquer</option>
                            <option value="T0">T0</option>
                            <option value="T1">T1</option>
                            <option value="T2">T2</option>
                            <option value="T3">T3</option>
                            <option value="T4">T4</option>
                            <option value="T5">T5</option>
                            <option value="T6">T6+</option>
                          </select>
                          <span className="pointer-events-none absolute right-3 top-2.5 text-zinc-400">▾</span>
                        </div>
                      </label>
                      <div className="flex items-end justify-between gap-2">
                        <button
                          type="button"
                          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-600 hover:border-sky-200 hover:text-sky-700"
                          onClick={() => setShowMoreFilters(true)}
                        >
                          +Filtros
                        </button>
                        <Button
                          className="h-11 flex-1 rounded-2xl bg-sky-700 px-4 text-sm font-semibold text-white hover:bg-sky-800"
                          onClick={handleTraditionalSearch}
                        >
                          <Search className="mr-2 h-4 w-4" />
                          Pesquisar
                        </Button>
                      </div>
                    </div>
                    {showMoreFilters ? (
                      <div
                        className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 py-6 sm:items-center"
                        onClick={() => setShowMoreFilters(false)}
                      >
                        <div
                          className="w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[85vh]"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
                            <div>
                              <p className="text-sm font-semibold text-zinc-900">+Filtros</p>
                              <p className="text-xs text-zinc-500">
                                Refine o seu pedido com detalhes adicionais.
                              </p>
                            </div>
                            <button
                              type="button"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 text-zinc-500 hover:border-sky-200 hover:text-sky-700"
                              onClick={() => setShowMoreFilters(false)}
                              aria-label="Fechar"
                            >
                              ✕
                            </button>
                          </div>
                          <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <label className="text-xs font-semibold text-zinc-500">
                              Área mín. (m²)
                              <input
                                type="number"
                                placeholder="de"
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.minArea}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    minArea: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Área máx. (m²)
                              <input
                                type="number"
                                placeholder="até"
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.maxArea}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    maxArea: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Casas de banho
                              <input
                                type="number"
                                placeholder="2"
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.baths}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    baths: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Piso
                              <input
                                type="number"
                                placeholder="3"
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.floor}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    floor: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Ano de construção
                              <input
                                type="number"
                                placeholder="2015"
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.yearBuilt}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    yearBuilt: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Classe energética
                              <select
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.energy}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    energy: event.target.value,
                                  }))
                                }
                              >
                                <option value="">Qualquer</option>
                                <option value="A+">A+</option>
                                <option value="A">A</option>
                                <option value="B">B</option>
                                <option value="B-">B-</option>
                                <option value="C">C</option>
                                <option value="D">D</option>
                                <option value="E">E</option>
                                <option value="F">F</option>
                              </select>
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Condomínio (mín.)
                              <div className="relative mt-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="de"
                                  className="w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700"
                                  value={traditionalForm.condoFeeMin}
                                  onChange={(event) =>
                                    setTraditionalForm((current) => ({
                                      ...current,
                                      condoFeeMin: formatCurrencyInput(event.target.value),
                                    }))
                                  }
                                />
                                <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-zinc-400">
                                  €
                                </span>
                              </div>
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Condomínio (máx.)
                              <div className="relative mt-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="até"
                                  className="w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700"
                                  value={traditionalForm.condoFeeMax}
                                  onChange={(event) =>
                                    setTraditionalForm((current) => ({
                                      ...current,
                                      condoFeeMax: formatCurrencyInput(event.target.value),
                                    }))
                                  }
                                />
                                <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-zinc-400">
                                  €
                                </span>
                              </div>
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              IMI (mín.)
                              <div className="relative mt-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="de"
                                  className="w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700"
                                  value={traditionalForm.imiMin}
                                  onChange={(event) =>
                                    setTraditionalForm((current) => ({
                                      ...current,
                                      imiMin: formatCurrencyInput(event.target.value),
                                    }))
                                  }
                                />
                                <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-zinc-400">
                                  €
                                </span>
                              </div>
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              IMI (máx.)
                              <div className="relative mt-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="até"
                                  className="w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 pr-10 text-sm text-zinc-700"
                                  value={traditionalForm.imiMax}
                                  onChange={(event) =>
                                    setTraditionalForm((current) => ({
                                      ...current,
                                      imiMax: formatCurrencyInput(event.target.value),
                                    }))
                                  }
                                />
                                <span className="pointer-events-none absolute right-3 top-2.5 text-xs text-zinc-400">
                                  €
                                </span>
                              </div>
                            </label>
                            <label className="text-xs font-semibold text-zinc-500 sm:col-span-2">
                              Características (ex.: renovado, garagem)
                              <input
                                type="text"
                                placeholder="Ex.: renovado, varanda, elevador"
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.features}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    features: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Destaque
                              <div className="mt-2 flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={traditionalForm.featured}
                                  onChange={(event) =>
                                    setTraditionalForm((current) => ({
                                      ...current,
                                      featured: event.target.checked,
                                    }))
                                  }
                                />
                                <span className="text-sm text-zinc-600">Somente destaque</span>
                              </div>
                            </label>
                            <label className="text-xs font-semibold text-zinc-500">
                              Status
                              <select
                                className="mt-1 w-full rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                                value={traditionalForm.status}
                                onChange={(event) =>
                                  setTraditionalForm((current) => ({
                                    ...current,
                                    status: event.target.value,
                                  }))
                                }
                              >
                                <option value="ACTIVE">Ativo</option>
                                <option value="INACTIVE">Inativo</option>
                              </select>
                            </label>
                            </div>
                          </div>
                          <div className="flex flex-col gap-3 border-t border-zinc-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <button
                              type="button"
                              className="text-sm font-semibold text-zinc-500 hover:text-sky-700"
                              onClick={() =>
                                setTraditionalForm((current) => ({
                                  ...current,
                                  baths: "",
                                  floor: "",
                                  yearBuilt: "",
                                  energy: "",
                                  condoFeeMin: "",
                                  condoFeeMax: "",
                                  imiMin: "",
                                  imiMax: "",
                                  features: "",
                                  featured: false,
                                  status: "ACTIVE",
                                }))
                              }
                            >
                              Limpar filtros
                            </button>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                className="h-10 rounded-2xl border-zinc-200 text-zinc-600"
                                onClick={() => setShowMoreFilters(false)}
                              >
                                Fechar
                              </Button>
                              <Button
                                className="h-10 rounded-2xl bg-sky-700 px-6 text-sm font-semibold text-white hover:bg-sky-800"
                                onClick={() => setShowMoreFilters(false)}
                              >
                                Aplicar filtros
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
                {promptQuery.trim() ? (
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-500">
                    <span className="relative flex h-5 w-5 items-center justify-center">
                      <span className="absolute inline-flex h-5 w-5 animate-ping rounded-full bg-sky-200 opacity-60" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-500" />
                    </span>
                    Analisando critérios…
                  </div>
                ) : null}

                <div className="hidden flex-wrap items-center justify-center gap-2 text-xs text-zinc-600 sm:flex sm:justify-start sm:text-sm">
                  {[
                    { label: "Perto do metro", icon: Train },
                    { label: "Com garagem", icon: Car },
                    { label: "Aceita pets", icon: PawPrint },
                    { label: "Vista mar", icon: Sun },
                    { label: "Novo", icon: Sparkles },
                  ].map((example) => (
                    <button
                      key={example.label}
                      type="button"
                      className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 font-semibold text-zinc-600 hover:border-sky-200 hover:text-sky-700"
                      onClick={() => {
                        setPromptQuery(example.label);
                        handleSearch();
                      }}
                    >
                      <example.icon className="h-4 w-4 text-sky-600" />
                      {example.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-center">

                  <Button
                    variant="outline"
                    className="h-11 flex-1 rounded-full border-sky-200 text-sky-700 hover:bg-sky-50 sm:flex-none sm:px-8"
                    asChild
                  >
                    <a href="/imoveis?map=1">
                      <MapPin className="mr-2 h-4 w-4" />
                      Explorar no mapa
                    </a>
                  </Button>
                </div>
                {showEmptyTooltip ? (
                  <div className="rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-xs text-sky-700">
                    Dica: cidade, tipologia e orçamento.
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-2">
              <h2 className={`${fraunces.className} text-2xl font-semibold text-zinc-900`}>Sugestões geradas para você</h2>
              <p className="text-sm text-zinc-500">Baseado em padrões de busca semelhantes ao seu</p>
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-sm hover:border-sky-200 hover:text-sky-700"
                onClick={() => handleSuggestionsScroll("left")}
                aria-label="Ver anteriores"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-sm hover:border-sky-200 hover:text-sky-700"
                onClick={() => handleSuggestionsScroll("right")}
                aria-label="Ver próximas"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div
            ref={suggestionsRef}
            className="mt-6 flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2"
          >
            {suggestedListings.map((listing) => (
              <article
                key={listing.id}
                className="group w-[85%] flex-shrink-0 snap-start rounded-3xl border border-sky-100 bg-white p-4 shadow-[0_18px_55px_-40px_rgba(15,23,42,0.25)] transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-[0_25px_60px_-35px_rgba(15,23,42,0.35)] sm:w-[48%] lg:w-[calc((100%-40px)/3)]"
              >
                <ListingThumbCarousel images={[listing.image]} title={listing.title} className="mb-4" />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold line-clamp-2">{listing.title}</h3>
                    <p className="text-xs text-zinc-500">{listing.location}</p>
                  </div>
                  <p className="text-sm font-semibold text-sky-800">{listing.price}</p>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-700">{listing.type}</span>
                  <span>{listing.area} m²</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {listing.badges.map((badge) => (
                    <span
                      key={`${listing.id}-${badge}`}
                      className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-semibold text-sky-700"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label={`Favoritar ${listing.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sky-100 text-sky-700 transition hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                  >
                    <Heart className="h-4 w-4" />
                  </button>
                  <a
                    href={`/imoveis/${listing.id}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 transition hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                    aria-label={`Ver detalhes de ${listing.title}`}
                  >
                    Ver detalhes
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1400px] rounded-[32px] border border-sky-100 bg-white px-4 py-8 shadow-[0_25px_70px_-45px_rgba(15,23,42,0.3)] sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2">
            <h2 className={`${fraunces.className} text-2xl font-semibold text-zinc-900`}>Patrocinado perto do que você procura</h2>
            <p className="text-sm text-zinc-500">Imóveis promovidos com base no seu interesse</p>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {sponsoredListings.map((listing) => (
              <article
                key={`sponsored-${listing.id}`}
                className="group rounded-3xl border border-sky-100 bg-white p-4 shadow-[0_18px_55px_-40px_rgba(15,23,42,0.25)] transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-[0_25px_60px_-35px_rgba(15,23,42,0.35)]"
              >
                <div className="mb-3 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-500">
                  <span>Patrocinado</span>
                </div>
                <ListingThumbCarousel images={[listing.image]} title={listing.title} className="mb-4" />
                <h3 className="text-base font-semibold line-clamp-2">{listing.title}</h3>
                <p className="text-xs text-zinc-500">{listing.location}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-700">{listing.type}</span>
                  <span>{listing.area} m²</span>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-sm font-semibold text-sky-800">{listing.price}</p>
                  <a
                    href={`/imoveis/${listing.id}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 transition hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                  >
                    Ver oferta
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-zinc-400">
            Anúncios são exibidos com base em correspondência semântica
          </p>
        </section>

        <section className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-[28px] border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-white px-5 py-8 shadow-[0_25px_60px_-45px_rgba(15,23,42,0.3)] sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className={`${fraunces.className} text-2xl font-semibold text-zinc-900`}>Quer resultados ainda mais precisos?</h3>
                <p className="mt-2 text-sm text-zinc-500">
                  A ProperIA cruza centenas de critérios invisíveis aos filtros tradicionais.
                </p>
              </div>
              <Button className="h-11 rounded-full bg-sky-700 px-6 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2">
                Ativar busca inteligente completa
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2">
            <h2 className={`${fraunces.className} text-2xl font-semibold text-zinc-900`}>Por que a busca da ProperIA é diferente?</h2>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                title: "Linguagem natural",
                text: "Descreva como falaria com um consultor. A ProperIA entende.",
                icon: Sparkles,
              },
              {
                title: "Ranking inteligente por contexto",
                text: "Prioriza o que realmente importa para a sua intenção.",
                icon: TrendingUp,
              },
              {
                title: "Aprendizado contínuo",
                text: "Melhora a cada clique, favorito e visita agendada.",
                icon: BadgeCheck,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-sky-100 bg-white p-5 shadow-[0_15px_45px_-35px_rgba(15,23,42,0.25)]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <h4 className="mt-4 text-base font-semibold text-zinc-900">{item.title}</h4>
                <p className="mt-2 hidden text-sm text-zinc-500 sm:block">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-[28px] border border-sky-100 bg-white px-5 py-8 shadow-[0_25px_60px_-45px_rgba(15,23,42,0.3)] sm:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-600">Para proprietários e agências</p>
                <h3 className={`${fraunces.className} mt-2 text-2xl font-semibold text-zinc-900`}>
                  Destaque seu imóvel exatamente para quem procura por ele.
                </h3>
                <p className="mt-2 text-sm text-zinc-500">
                  A ProperIA conecta anunciantes a pessoas com intenção real de compra ou arrendamento.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button className="h-11 rounded-full bg-sky-700 px-6 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2">
                  Anunciar imóvel
                </Button>
                <Button
                  variant="outline"
                  className="h-11 rounded-full border-sky-200 px-6 text-sm font-semibold text-sky-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                >
                  Ver planos para agências
                </Button>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Performance comprovada", value: "+3,2x" },
                { label: "Tempo médio até lead", value: "2h" },
                { label: "CTR patrocinado", value: "8,4%" },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-2xl border border-sky-100 bg-sky-50 px-4 py-4 text-center"
                >
                  <p className="text-2xl font-semibold text-sky-800">{metric.value}</p>
                  <p className="text-xs text-zinc-500">{metric.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <footer className="mt-4 bg-[#0b1f3a] px-4 py-10 text-slate-200 sm:px-6 lg:px-8">
          <div className="mx-auto grid w-full max-w-[1400px] gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm font-semibold text-white">ProperIA</p>
              <p className="mt-2 text-xs text-slate-300">
                Busca inteligente de imóveis em Portugal com linguagem natural.
              </p>
            </div>
            <div className="text-xs">
              <p className="font-semibold text-white">Produto</p>
              <ul className="mt-2 space-y-1 text-slate-300">
                <li>Busca prompt-first</li>
                <li>Alertas de preço</li>
                <li>Visitas online</li>
              </ul>
            </div>
            <div className="text-xs">
              <p className="font-semibold text-white">Empresa</p>
              <ul className="mt-2 space-y-1 text-slate-300">
                <li>Sobre</li>
                <li>Carreiras</li>
                <li>Contato</li>
              </ul>
            </div>
            <div className="text-xs">
              <p className="font-semibold text-white">Suporte</p>
              <ul className="mt-2 space-y-1 text-slate-300">
                <li>Central de ajuda</li>
                <li>Termos de uso</li>
                <li>Privacidade</li>
              </ul>
            </div>
          </div>
          <div className="mx-auto mt-8 w-full max-w-[1400px] border-t border-white/10 pt-4 text-xs text-slate-400">
            © 2026 ProperIA. Todos os direitos reservados.
          </div>
        </footer>
      </main>
      <div
        className={`fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 transition ${
          showMobileCta && !keyboardOpen
            ? "opacity-100"
            : "opacity-0 pointer-events-none"
        } sm:hidden`}
      >
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/90 px-5 py-2 text-xs font-semibold text-sky-700 shadow-sm"
          onClick={() => handleSearch()}
        >
          <Search className="h-4 w-4" />
          Buscar imóveis
        </button>
      </div>
      {showMobileMenu ? (
        <div className="fixed inset-0 z-40 bg-black/40 p-4 md:hidden">
          <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-5 shadow-xl">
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
                Ver imóveis
              </a>
              <a className="hover:text-zinc-900" href="#">
                Favoritos
              </a>
              <a className="hover:text-zinc-900" href="#">
                Alertas
              </a>
            </nav>
            <div className="mt-5 flex items-center gap-3">
              <LanguageSwitcher />
              <UserStatus />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
