"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import { Logo } from "@/components/branding/Logo";
import { UserStatus } from "@/components/auth/UserStatus";

type VisitItem = {
  id: string;
  scheduledAt: string;
  status: string;
  listing?: {
    id: string;
    title: string;
    location?: string | null;
    images?: string[];
  } | null;
  advertiser?: { name?: string | null } | null;
};

const statusLabel: Record<string, string> = {
  REQUESTED: "Solicitada",
  CONFIRMED: "Confirmada",
  COMPLETED: "Concluida",
  CANCELLED: "Cancelada",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MinhasVisitasPage() {
  const { status } = useSession();
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState<VisitItem[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  useEffect(() => {
    if (status !== "authenticated") {
      setLoading(false);
      return;
    }

    let active = true;
    const loadVisits = async () => {
      try {
        const response = await fetch("/api/visits");
        if (!response.ok) return;
        const data = (await response.json()) as { visits?: VisitItem[] };
        if (active) setVisits(data.visits ?? []);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadVisits();
    return () => {
      active = false;
    };
  }, [status]);

  const orderedVisits = useMemo(
    () =>
      [...visits].sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      ),
    [visits]
  );

  const handleCancelVisit = async (visitId: string) => {
    setCancellingId(visitId);
    try {
      const response = await fetch(`/api/visits/${visitId}`, {
        method: "PATCH",
      });
      if (!response.ok) throw new Error("cancel failed");
      setVisits((prev) =>
        prev.map((visit) =>
          visit.id === visitId ? { ...visit, status: "CANCELLED" } : visit
        )
      );
      setToast({ type: "success", message: "Visita cancelada com sucesso." });
      setTimeout(() => setToast(null), 2500);
    } catch {
      setToast({ type: "error", message: "Não foi possível cancelar a visita." });
      setTimeout(() => setToast(null), 2500);
    } finally {
      setCancellingId(null);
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
              <Link className="text-zinc-900" href="/minhas-visitas">
                Minhas visitas
              </Link>
              <Link className="hover:text-zinc-900" href="/perfil">
                Perfil
              </Link>
            </nav>
            <UserStatus />
          </div>
        </div>
      </header>

      <main className="page-ambient mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10">
        <section className="surface-card p-6">
          <h1 className="text-2xl font-semibold">Minhas visitas</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Veja os agendamentos dos imóveis que você marcou.
          </p>
        </section>

        {loading ? (
          <section className="surface-card p-6 text-sm text-zinc-600">
            Carregando visitas...
          </section>
        ) : orderedVisits.length === 0 ? (
          <section className="surface-card p-6">
            <p className="text-sm text-zinc-600">Você não tem visita marcada.</p>
          </section>
        ) : (
          <section className="grid gap-4">
            {orderedVisits.map((visit) => (
              <article key={visit.id} className="surface-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-sky-100 bg-zinc-100">
                      {visit.listing?.images?.[0] ? (
                        <img
                          src={visit.listing.images[0]}
                          alt={visit.listing?.title ?? "Imóvel"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
                          Sem foto
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                    <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                      {formatDateTime(visit.scheduledAt)}
                    </p>
                    <h2 className="text-lg font-semibold">
                      {visit.listing?.title ?? "Imóvel"}
                    </h2>
                    <p className="text-sm text-zinc-600">
                      {visit.listing?.location ?? "Localização não informada"}
                    </p>
                    <p className="text-sm text-zinc-600">
                      Anunciante: {visit.advertiser?.name ?? "Não informado"}
                    </p>
                  </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                      {statusLabel[visit.status] ?? visit.status}
                    </span>
                    {visit.status === "REQUESTED" || visit.status === "CONFIRMED" ? (
                      <button
                        type="button"
                        className="rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        disabled={cancellingId === visit.id}
                        onClick={() => handleCancelVisit(visit.id)}
                      >
                        Cancelar visita
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
      {toast ? (
        <div
          className={`fixed bottom-6 right-6 z-30 rounded-2xl px-4 py-3 text-sm text-white shadow-lg ${
            toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
