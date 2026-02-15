"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { UserStatus } from "@/components/auth/UserStatus";
import { MapboxMap } from "@/components/map/MapboxMap";

const steps = [
  "Dados do imovel",
  "Fotos e midia",
  "Localizacao",
  "Publicacao",
];

const propertyTypes = ["Apartamento", "Moradia", "Loft", "Terreno", "Trespasse"];
const amenities = [
  "Varanda",
  "Garagem",
  "Piscina",
  "Elevador",
  "Suite",
  "Jardim",
  "Vista mar",
  "Mobilado",
];

const lisbonCenter: [number, number] = [-9.142685, 38.736946];

export default function AddPropertyPage() {
  const [stepIndex, setStepIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [type, setType] = useState(propertyTypes[0]);
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [rooms, setRooms] = useState("T2");
  const [area, setArea] = useState("");
  const [yearBuilt, setYearBuilt] = useState("");
  const [description, setDescription] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([
    "https://picsum.photos/seed/new-001/1200/800",
  ]);
  const [mapCenter, setMapCenter] = useState<[number, number]>(lisbonCenter);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [publishSuccess, setPublishSuccess] = useState(false);

  const progress = useMemo(() => {
    return Math.round(((stepIndex + 1) / steps.length) * 100);
  }, [stepIndex]);

  const canGoBack = stepIndex > 0;
  const canGoForward = stepIndex < steps.length - 1;

  const handleNext = () => {
    if (canGoForward) setStepIndex((prev) => prev + 1);
  };

  const handleBack = () => {
    if (canGoBack) setStepIndex((prev) => prev - 1);
  };

  const toggleAmenity = (value: string) => {
    setSelectedAmenities((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const updatePhoto = (index: number, value: string) => {
    setPhotoUrls((current) =>
      current.map((item, position) => (position === index ? value : item))
    );
  };

  const addPhoto = () => {
    setPhotoUrls((current) => [...current, ""]);
  };

  const removePhoto = (index: number) => {
    setPhotoUrls((current) => current.filter((_, position) => position !== index));
  };

  const handlePublish = () => {
    setPublishSuccess(true);
    setTimeout(() => setPublishSuccess(false), 2500);
  };

  const handleMapClick = (payload: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
    district?: string;
    council?: string;
  }) => {
    setMapCenter([payload.lng, payload.lat]);
    if (payload.city) setCity(payload.city);
    if (payload.district || payload.council) {
      setDistrict(payload.district || payload.council || "");
    }
    if (payload.address) setAddress(payload.address);
  };

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-zinc-900">
      <header className="sticky top-0 z-20 flex h-16 items-center border-b border-white/40 bg-white/70 backdrop-blur">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex">
              <Link className="hover:text-zinc-900" href="/imoveis">
                Ver imoveis
              </Link>
              <Link className="text-zinc-900" href="/add-property">
                Anunciar
              </Link>
              <Link className="hover:text-zinc-900" href="/my-properties">
                Meus anuncios
              </Link>
            </nav>
            <UserStatus />
          </div>
        </div>
      </header>

      <main className="page-ambient mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
        <section className="surface-card animate-float-in p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-3xl font-semibold">Cadastrar anuncio</h2>
              <p className="mt-2 text-sm text-zinc-600">
                Publique seu imovel em poucos passos com um fluxo guiado.
              </p>
            </div>
            <div className="flex items-center gap-3 text-sm text-zinc-500">
              <span>Passo {stepIndex + 1}</span>
              <span>•</span>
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

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] min-w-0">
          <div className="surface-card animate-float-in p-6">
            {stepIndex === 0 ? (
              <div className="flex flex-col gap-4 text-sm">
                <h3 className="text-lg font-semibold">Dados do imovel</h3>
                <label className="flex flex-col gap-2">
                  Titulo do anuncio
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                    placeholder="T2 moderno com varanda"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  Tipo de imovel
                  <select
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                    value={type}
                    onChange={(event) => setType(event.target.value)}
                  >
                    {propertyTypes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-2">
                    Tipologia
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      placeholder="T2"
                      value={rooms}
                      onChange={(event) => setRooms(event.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Area (m2)
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      placeholder="85"
                      value={area}
                      onChange={(event) => setArea(event.target.value)}
                    />
                  </label>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-2">
                    Preco (EUR)
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      placeholder="350000"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Ano de construcao
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      placeholder="2018"
                      value={yearBuilt}
                      onChange={(event) => setYearBuilt(event.target.value)}
                    />
                  </label>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    Diferenciais
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {amenities.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${
                          selectedAmenities.includes(item)
                            ? "border-sky-500 bg-sky-500 text-white"
                            : "border-sky-100 bg-white text-zinc-600"
                        }`}
                        onClick={() => toggleAmenity(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {stepIndex === 1 ? (
              <div className="flex flex-col gap-4 text-sm">
                <h3 className="text-lg font-semibold">Fotos e midia</h3>
                <p className="text-sm text-zinc-600">
                  Adicione URLs das fotos (pode usar um CDN publico ou imagens proprias).
                </p>
                <div className="flex flex-col gap-3">
                  {photoUrls.map((url, index) => (
                    <div key={`photo-${index}`} className="flex items-center gap-2">
                      <input
                        className="h-10 flex-1 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                        placeholder="https://..."
                        value={url}
                        onChange={(event) => updatePhoto(index, event.target.value)}
                      />
                      <Button
                        variant="outline"
                        className="rounded-full"
                        type="button"
                        onClick={() => removePhoto(index)}
                      >
                        Remover
                      </Button>
                    </div>
                  ))}
                  <Button variant="secondary" className="rounded-full" type="button" onClick={addPhoto}>
                    Adicionar foto
                  </Button>
                </div>
              </div>
            ) : null}

            {stepIndex === 2 ? (
              <div className="flex flex-col gap-4 text-sm">
                <h3 className="text-lg font-semibold">Localizacao</h3>
                <label className="flex flex-col gap-2">
                  Cidade
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                    placeholder="Lisboa"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  Bairro / zona
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                    placeholder="Arroios"
                    value={district}
                    onChange={(event) => setDistrict(event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  Endereco completo
                  <input
                    className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                    placeholder="Rua, numero e codigo postal"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                  />
                </label>
                <div className="pt-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                    Mapa do imovel
                  </p>
                  <div className="mt-3 h-64 w-full overflow-hidden rounded-2xl border border-sky-100 bg-white">
                    <MapboxMap
                      className="h-full w-full"
                      center={mapCenter}
                      zoom={14}
                      showMarker
                      onMapClick={handleMapClick}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {stepIndex === 3 ? (
              <div className="flex flex-col gap-4 text-sm">
                <h3 className="text-lg font-semibold">Publicacao</h3>
                <label className="flex flex-col gap-2">
                  Descricao detalhada
                  <textarea
                    className="min-h-[120px] rounded-xl border border-sky-100 bg-white px-3 py-2 text-sm"
                    placeholder="Descreva o imovel, os pontos fortes e o entorno."
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </label>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-2">
                    Nome do responsavel
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      placeholder="Seu nome"
                      value={contactName}
                      onChange={(event) => setContactName(event.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    Telefone
                    <input
                      className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                      placeholder="+351 9xx xxx xxx"
                      value={contactPhone}
                      onChange={(event) => setContactPhone(event.target.value)}
                    />
                  </label>
                </div>
                <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                    Resumo do anuncio
                  </p>
                  <ul className="mt-2 text-sm text-zinc-700">
                    <li>{title || "Titulo pendente"}</li>
                    <li>{type} • {rooms} • {area ? `${area} m2` : "area pendente"}</li>
                    <li>{city || "Cidade pendente"} • {district || "Zona pendente"}</li>
                    <li>{price ? `${price} EUR` : "Preco pendente"}</li>
                  </ul>
                </div>
              </div>
            ) : null}
          </div>

          <aside className="flex flex-col gap-6">
            <div className="surface-card animate-float-in p-6">
              <h3 className="text-lg font-semibold">Checklist rapido</h3>
              <ul className="mt-4 flex flex-col gap-2 text-sm text-zinc-600">
                <li>• Informe o endereco completo.</li>
                <li>• Adicione 5+ fotos de qualidade.</li>
                <li>• Use um titulo curto e objetivo.</li>
                <li>• Destaque diferenciais do imovel.</li>
              </ul>
            </div>
            <div className="surface-card animate-float-in p-6">
              <h3 className="text-lg font-semibold">Visibilidade</h3>
              <p className="mt-2 text-sm text-zinc-600">
                Anuncios completos recebem mais contatos e visitas.
              </p>
              <div className="mt-4 flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                  <span>Fotos adicionadas</span>
                  <span className="font-medium text-zinc-900">{photoUrls.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-2">
                  <span>Diferenciais</span>
                  <span className="font-medium text-zinc-900">{selectedAmenities.length}</span>
                </div>
              </div>
            </div>
          </aside>
        </section>

        <section className="surface-card animate-float-in p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <Button variant="outline" className="rounded-full" onClick={handleBack} disabled={!canGoBack}>
                Voltar
              </Button>
              <Button variant="secondary" className="rounded-full" onClick={handleNext} disabled={!canGoForward}>
                Proximo passo
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" className="rounded-full">
                Salvar rascunho
              </Button>
              <Button className="rounded-full" onClick={handlePublish} disabled={stepIndex !== steps.length - 1}>
                Publicar anuncio
              </Button>
            </div>
          </div>
          {publishSuccess ? (
            <p className="mt-3 text-sm text-sky-700">
              Anuncio publicado com sucesso. A equipe ira validar em breve.
            </p>
          ) : null}
        </section>
      </main>
    </div>
  );
}
