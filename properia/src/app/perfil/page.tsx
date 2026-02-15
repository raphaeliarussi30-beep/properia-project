"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

import { Logo } from "@/components/branding/Logo";
import { Button } from "@/components/ui/button";
import { UserStatus } from "@/components/auth/UserStatus";

const preferences = [
  "Novos anuncios na minha zona",
  "Alertas de queda de preco",
  "Sugestoes personalizadas",
  "Notificacoes por WhatsApp",
];

type VisitItem = {
  id: string;
  scheduledAt: string;
  status: string;
  listing: { title: string };
  advertiser: { name: string | null };
};

type ProfileData = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  preferences: string[];
  image?: string | null;
  organizationMemberships?: Array<{
    role: string;
    region: string | null;
    organization: {
      id: string;
      name: string;
      inviteCode: string;
      managerInviteCode?: string | null;
    };
  }>;
};

export default function ProfilePage() {
  const { status, update } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Cliente");
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([
    preferences[0],
    preferences[2],
  ]);
  const [saved, setSaved] = useState(false);
  const [visits, setVisits] = useState<VisitItem[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [orgInfo, setOrgInfo] = useState<ProfileData["organizationMemberships"][0] | null>(
    null
  );

  const togglePreference = (value: string) => {
    setSelectedPrefs((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const handleSave = async () => {
    setSaveError(null);
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, preferences: selectedPrefs }),
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setSaveError(data.error ?? "Nao foi possivel salvar.");
      return;
    }
    const data = (await response.json().catch(() => ({}))) as {
      user?: { name?: string | null; email?: string | null; image?: string | null };
    };
    if (data.user) {
      await update?.({
        name: data.user.name ?? undefined,
        email: data.user.email ?? undefined,
        image: data.user.image ?? undefined,
      });
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  useEffect(() => {
    if (status !== "authenticated") {
      setVisitsLoading(false);
      return;
    }
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) return;
        const data = (await response.json()) as { user?: ProfileData };
        if (!active || !data.user) return;
        setName(data.user.name ?? "");
        setEmail(data.user.email ?? "");
        setPhone(data.user.phone ?? "");
        setRole(data.user.role === "ADVERTISER" ? "Anunciante" : "Cliente");
        if (data.user.preferences?.length) {
          setSelectedPrefs(data.user.preferences);
        }
        setAvatarUrl(data.user.image ?? null);
        setOrgInfo(data.user.organizationMemberships?.[0] ?? null);
      } finally {
        if (active) setProfileLoading(false);
      }
    };
    const loadVisits = async () => {
      try {
        const response = await fetch("/api/visits");
        if (!response.ok) return;
        const data = (await response.json()) as { visits?: VisitItem[] };
        if (active) setVisits(data.visits ?? []);
      } finally {
        if (active) setVisitsLoading(false);
      }
    };
    loadVisits();
    loadProfile();
    return () => {
      active = false;
    };
  }, [status]);

  const handleCancelVisit = async (visitId: string) => {
    const response = await fetch(`/api/visits/${visitId}`, { method: "PATCH" });
    if (!response.ok) return;
    setVisits((prev) =>
      prev.map((visit) =>
        visit.id === visitId ? { ...visit, status: "CANCELLED" } : visit
      )
    );
  };

  const formatDateTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("pt-PT", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setSaveError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setSaveError(data.error ?? "Nao foi possivel enviar a foto.");
        return;
      }
      const data = (await response.json()) as { url?: string };
      if (data.url) {
        setAvatarUrl(data.url);
        await update?.({ image: data.url });
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-zinc-900">
      <header className="sticky top-0 z-20 border-b border-white/40 bg-white/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-6">
            <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex">
              <Link className="hover:text-zinc-900" href="/imoveis">
                Ver imoveis
              </Link>
              <Link className="hover:text-zinc-900" href="/favoritos">
                Favoritos
              </Link>
              <Link className="text-zinc-900" href="/perfil">
                Perfil
              </Link>
            </nav>
            <UserStatus />
          </div>
        </div>
      </header>

      <main className="page-ambient mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
        <section className="surface-card animate-float-in p-6">
          <h2 className="text-3xl font-semibold">Meu perfil</h2>
          <p className="mt-2 text-sm text-zinc-600">
            Atualize seus dados e escolha como receber novidades.
          </p>
          {orgInfo ? (
            <div className="mt-4 rounded-2xl border border-sky-100 bg-sky-50/70 p-4 text-sm text-zinc-700">
              <p className="text-xs uppercase tracking-[0.2em] text-sky-700">
                Conta de imobiliaria
              </p>
              <div className="mt-3 grid gap-2 md:grid-cols-3">
                <div>
                  <p className="text-xs text-zinc-500">Imobiliaria</p>
                  <p className="font-semibold">{orgInfo.organization.name}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Perfil</p>
                  <p className="font-semibold">{orgInfo.role}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Regiao</p>
                  <p className="font-semibold">{orgInfo.region ?? "Nao definido"}</p>
                </div>
              </div>
              {orgInfo.role === "ADMIN" ? (
                <div className="mt-4 grid gap-2 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs text-zinc-600">
                  <div>
                    Convite AGENT:{" "}
                    <span className="font-semibold text-sky-700">
                      {orgInfo.organization.inviteCode}
                    </span>
                  </div>
                  {orgInfo.organization.managerInviteCode ? (
                    <div>
                      Convite MANAGER:{" "}
                      <span className="font-semibold text-sky-700">
                        {orgInfo.organization.managerInviteCode}
                      </span>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {orgInfo.role === "ADMIN" || orgInfo.role === "MANAGER" ? (
                <div className="mt-4">
                  <Button className="rounded-full" asChild>
                    <Link href="/anunciante/equipe">Gerenciar equipe</Link>
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-sky-100 text-lg font-semibold text-sky-700">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Avatar"
                  className="h-full w-full object-cover"
                />
              ) : (
                (name?.[0] ?? "?")
              )}
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
                Foto do perfil
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploading}
                className="text-xs text-zinc-600 file:mr-3 file:rounded-full file:border-0 file:bg-sky-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-sky-500"
              />
              {uploading ? (
                <span className="text-xs text-zinc-500">A enviar foto...</span>
              ) : null}
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] min-w-0">
          <div className="surface-card animate-float-in p-6">
            <h3 className="text-lg font-semibold">Dados pessoais</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              <label className="flex flex-col gap-2">
                Nome completo
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  value={name}
                  disabled={profileLoading}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-2">
                Email
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  value={email}
                  disabled={profileLoading}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-2">
                Telefone
                <input
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  value={phone}
                  disabled={profileLoading}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-2">
                Perfil
                <select
                  className="h-10 rounded-xl border border-sky-100 bg-white px-3 text-sm"
                  value={role}
                  disabled
                  onChange={(event) => setRole(event.target.value)}
                >
                  <option>Cliente</option>
                  <option>Anunciante</option>
                </select>
              </label>
            </div>
          </div>

          <div className="surface-card animate-float-in p-6">
            <h3 className="text-lg font-semibold">Preferencias</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Selecione os alertas e comunicacoes desejadas.
            </p>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              {preferences.map((item) => (
                <label
                  key={item}
                  className="flex items-center justify-between rounded-2xl border border-sky-100 bg-white px-4 py-3"
                >
                  <span>{item}</span>
                  <input
                    type="checkbox"
                    checked={selectedPrefs.includes(item)}
                    onChange={() => togglePreference(item)}
                    className="h-4 w-4 accent-sky-600"
                  />
                </label>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-xs text-zinc-600">
              Para alterar notificacoes de email, confirme seu endereco.
            </div>
          </div>
        </section>

        <section className="surface-card animate-float-in p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-semibold">Seguranca da conta</h3>
              <p className="mt-2 text-sm text-zinc-600">
                Atualize sua senha e preferencia de acesso.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" className="rounded-full">
                Alterar senha
              </Button>
              <Button className="rounded-full" onClick={handleSave}>
                Salvar alteracoes
              </Button>
            </div>
          </div>
          {saved ? (
            <p className="mt-3 text-sm text-sky-700">
              Dados atualizados com sucesso.
            </p>
          ) : null}
          {saveError ? (
            <p className="mt-3 text-sm text-rose-600">{saveError}</p>
          ) : null}
        </section>

        <section className="surface-card animate-float-in p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Minhas visitas</h3>
              <p className="mt-2 text-sm text-zinc-600">
                Acompanhe os agendamentos feitos nos imoveis.
              </p>
            </div>
            <Button variant="outline" className="rounded-full">
              Ver calendario
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-3 text-sm">
            {visitsLoading ? (
              <div className="rounded-2xl border border-sky-100 bg-white px-4 py-3 text-zinc-500">
                A carregar visitas...
              </div>
            ) : null}
            {!visitsLoading && !visits.length ? (
              <div className="rounded-2xl border border-sky-100 bg-white px-4 py-3 text-zinc-500">
                Nenhuma visita agendada.
              </div>
            ) : null}
            {visits.map((visit) => (
              <div
                key={visit.id}
                className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-white px-4 py-3 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-semibold text-zinc-800">{visit.listing.title}</p>
                  <p className="text-xs text-zinc-500">
                    {formatDateTime(visit.scheduledAt)} •{" "}
                    {visit.advertiser.name ?? "Anunciante"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-sky-100 px-3 py-1 text-xs text-sky-700">
                    {visit.status}
                  </span>
                  {visit.status !== "CANCELLED" ? (
                    <Button
                      variant="outline"
                      className="rounded-full text-xs"
                      onClick={() => handleCancelVisit(visit.id)}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
