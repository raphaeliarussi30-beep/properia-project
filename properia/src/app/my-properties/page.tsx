"use client";

import { useEffect, useState } from "react";

import { Logo } from "@/components/branding/Logo";
import { Button } from "@/components/ui/button";
import { UserStatus } from "@/components/auth/UserStatus";

type ListingItem = {
  id: string;
  title: string;
  location: string;
  details: string;
  price: number;
  status: string;
};

export default function MyPropertiesPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadListings = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/advertiser/listings");
      if (!response.ok) throw new Error("fetch failed");
      const data = (await response.json()) as { listings: ListingItem[] };
      setListings(data.listings ?? []);
    } catch {
      setError("Nao foi possivel carregar os imoveis.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Deseja remover este imovel?")) return;
    try {
      const response = await fetch(`/api/advertiser/listings/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("delete failed");
      setListings((current) => current.filter((item) => item.id !== id));
    } catch {
      setError("Nao foi possivel remover o imovel.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-zinc-900">
      <header className="sticky top-0 z-20 border-b border-white/40 bg-white/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-3">
            <Button variant="outline" asChild>
              <a href="/imoveis">Ver vitrine</a>
            </Button>
            <UserStatus />
          </div>
        </div>
      </header>

      <main className="page-ambient mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
        <section className="surface-card p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-sky-700">
                Area do anunciante
              </p>
              <h1 className="text-2xl font-semibold">Meus imoveis</h1>
              <p className="text-sm text-zinc-600">
                Gerencie seus anuncios ativos e em revisao.
              </p>
            </div>
            <Button className="rounded-full px-6" asChild>
              <a href="/anunciante/imoveis/novo">Novo imovel</a>
            </Button>
          </div>
        </section>

        {loading ? (
          <div className="surface-card p-6 text-sm text-zinc-600">
            A carregar imoveis...
          </div>
        ) : error ? (
          <div className="surface-card p-6 text-sm text-red-600">{error}</div>
        ) : (
          <section className="grid gap-4 md:grid-cols-2">
            {listings.map((listing) => (
              <article
                key={listing.id}
                className="surface-card flex flex-col gap-3 p-5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">{listing.title}</h2>
                    <p className="text-sm text-zinc-500">{listing.location}</p>
                  </div>
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
                    {listing.status ?? "Publicado"}
                  </span>
                </div>
                <p className="text-sm text-zinc-600">{listing.details}</p>
                <div className="flex items-center justify-between">
                  <p className="text-base font-semibold">
                    € {Number(listing.price).toLocaleString("pt-PT")}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" className="rounded-full px-3" asChild>
                      <a href={`/anunciante/imoveis/${listing.id}/editar`}>
                        Editar
                      </a>
                    </Button>
                    <Button
                      className="rounded-full px-3"
                      variant="outline"
                      onClick={() => handleDelete(listing.id)}
                    >
                      Remover
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
