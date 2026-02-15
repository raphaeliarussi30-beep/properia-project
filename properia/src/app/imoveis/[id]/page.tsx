import type { Metadata } from "next";
import { ListingDetailsClient } from "@/components/listings/ListingDetailsClient";
import type { ListingView } from "@/types/listings";
import {
  getListingById,
  getListingBySlug,
  listListings,
} from "@/services/listingsService";
import { parseSearchQuery } from "@/services/search/parseSearchQuery";
import type { SearchIntent } from "@/services/search/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = {
  params: Promise<{ id?: string | string[] }>;
  searchParams?: Promise<{ q?: string }>;
};

function normalizeId(value: string) {
  const trimmed = value.split("?")[0]?.split("#")[0] ?? value;
  return trimmed.trim();
}

function parseRouteId(value: string) {
  const normalized = normalizeId(safeDecode(value));
  if (normalized.includes("-")) {
    const parts = normalized.split("-");
    const idPart = parts[parts.length - 1];
    const slugPart = parts.slice(0, -1).join("-");
    if (isCuid(idPart)) {
      return { id: idPart, slug: slugPart };
    }
    return { id: normalized, slug: normalized };
  }
  return { id: normalized, slug: normalized };
}

function isCuid(value: string) {
  return /^c[a-z0-9]{24}$/.test(value);
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function fetchListings(): Promise<ListingView[]> {
  const result = await listListings();
  return result.listings;
}

async function fetchListingById(id: string): Promise<ListingView | null> {
  const byId = await getListingById(id);
  if (byId) return byId;
  const bySlug = await getListingBySlug(id);
  if (bySlug) return bySlug;
  const allListings = (await listListings()).listings;
  const normalized = id.toLowerCase();
  return (
    allListings.find((item) => item.id.toLowerCase() === normalized) ??
    allListings.find((item) => item.slug?.toLowerCase() === normalized) ??
    null
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const raw = Array.isArray(resolvedParams?.id)
    ? resolvedParams?.id[0]
    : resolvedParams?.id;
  const resolved = raw ? parseRouteId(raw) : null;
  const listing = resolved ? await fetchListingById(resolved.id) : null;
  const slugListing =
    !listing && resolved?.slug ? await fetchListingBySlug(resolved.slug) : null;
  const resolvedListing = listing ?? slugListing;

  if (!resolvedListing) {
    return {
      title: "Imovel nao encontrado | ProperIA",
      description: "Detalhes de imoveis disponiveis na ProperIA.",
    };
  }

  return {
    title: `${resolvedListing.title} | ProperIA`,
    description: resolvedListing.description,
    openGraph: {
      title: `${resolvedListing.title} | ProperIA`,
      description: resolvedListing.description,
      images: resolvedListing.images?.[0]
        ? [{ url: resolvedListing.images[0] }]
        : undefined,
    },
  };
}

export default async function ListingDetailsPage({ params, searchParams }: PageProps) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const query = resolvedSearch?.q;
  let intent: SearchIntent | null = null;
  if (query) {
    try {
      intent = await parseSearchQuery(query);
    } catch {
      intent = null;
    }
  }
  const raw = Array.isArray(resolvedParams?.id)
    ? resolvedParams?.id[0]
    : resolvedParams?.id;
  const resolved = raw ? parseRouteId(raw) : null;
  const listing = resolved ? await fetchListingById(resolved.id) : null;
  const slugListing =
    !listing && resolved?.slug ? await fetchListingBySlug(resolved.slug) : null;
  const listings = listing || slugListing ? [] : await fetchListings();
  const fallback = listing ?? slugListing ?? listings[0];

  if (!fallback) {
    return (
      <div className="min-h-screen bg-[#f7f4ef] text-zinc-900">
        <main className="mx-auto w-full max-w-4xl px-6 py-16 text-center">
          <h1 className="text-2xl font-semibold">Imovel nao encontrado</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Ainda nao temos anuncios disponiveis.
          </p>
        </main>
      </div>
    );
  }

  return (
    <ListingDetailsClient
      listing={fallback}
      missing={!listing && !slugListing}
      searchQuery={query}
      intent={intent}
    />
  );
}
