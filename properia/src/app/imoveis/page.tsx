import { redirect } from "next/navigation";
import { ListingsChatView } from "@/components/listings/ListingsChatView";
import { ListingsHeader } from "@/components/layout/ListingsHeader";
import { searchListings } from "@/services/search/searchService";

const normalizeSort = (value?: string) => {
  const allowed = new Set(["relevance", "price_asc", "price_desc", "newest"]);
  if (!value) return undefined;
  return allowed.has(value) ? value : undefined;
};

export default async function ListingsPage({
  searchParams,
}: {
  searchParams?: Promise<{
    q?: string | string[];
    sort?: string | string[];
    search?: string | string[];
    city?: string | string[];
    minPrice?: string | string[];
    maxPrice?: string | string[];
    rooms?: string | string[];
    baths?: string | string[];
    minArea?: string | string[];
    maxArea?: string | string[];
    floor?: string | string[];
    yearBuilt?: string | string[];
    energy?: string | string[];
    condoFeeMin?: string | string[];
    condoFeeMax?: string | string[];
    imiMin?: string | string[];
    imiMax?: string | string[];
    features?: string | string[];
    featured?: string | string[];
    status?: string | string[];
    propertyType?: string | string[];
    offerType?: string | string[];
  }>;
}) {
  const resolvedParams = await searchParams;
  if (!resolvedParams || Object.keys(resolvedParams).length === 0) {
    redirect("/");
  }
  const getParam = (value?: string | string[]) =>
    Array.isArray(value) ? value[0] : value;

  const query = getParam(resolvedParams?.q);
  if (query !== undefined && !query.trim()) {
    redirect("/");
  }
  const sort = normalizeSort(getParam(resolvedParams?.sort));
  const searchParam = getParam(resolvedParams?.search);
  const city = getParam(resolvedParams?.city)?.trim();
  const minPrice = getParam(resolvedParams?.minPrice)?.trim();
  const maxPrice = getParam(resolvedParams?.maxPrice)?.trim();
  const rooms = getParam(resolvedParams?.rooms)?.trim();
  const baths = getParam(resolvedParams?.baths)?.trim();
  const minArea = getParam(resolvedParams?.minArea)?.trim();
  const maxArea = getParam(resolvedParams?.maxArea)?.trim();
  const floor = getParam(resolvedParams?.floor)?.trim();
  const yearBuilt = getParam(resolvedParams?.yearBuilt)?.trim();
  const energy = getParam(resolvedParams?.energy)?.trim();
  const condoFeeMin = getParam(resolvedParams?.condoFeeMin)?.trim();
  const condoFeeMax = getParam(resolvedParams?.condoFeeMax)?.trim();
  const imiMin = getParam(resolvedParams?.imiMin)?.trim();
  const imiMax = getParam(resolvedParams?.imiMax)?.trim();
  const featuresRaw = getParam(resolvedParams?.features)?.trim();
  const featuredRaw = getParam(resolvedParams?.featured)?.trim();
  const status = getParam(resolvedParams?.status)?.trim();
  const propertyType = getParam(resolvedParams?.propertyType)?.trim();
  const offerType = getParam(resolvedParams?.offerType)?.trim();

  const toNumber = (value?: string) => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const toInt = (value?: string) => {
    const parsed = toNumber(value);
    return parsed === undefined ? undefined : Math.round(parsed);
  };
  const parseRooms = (value?: string) => {
    if (!value) return undefined;
    const match = value.match(/\d+/);
    return match ? toInt(match[0]) : undefined;
  };

  const features = featuresRaw
    ? featuresRaw
        .split(/[,;]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    : undefined;

  const searchType =
    searchParam === "traditional" ? "traditional" : "prompt";
  const { results, intent } = await searchListings({
    q: query ?? "",
    mode: searchType === "traditional" ? "hard" : "auto",
    page: 1,
    limit: 12,
    explicitFilters: {
      city: city ? [city] : undefined,
      minPrice: toInt(minPrice),
      maxPrice: toInt(maxPrice),
      rooms: rooms
        ? [parseRooms(rooms) ?? 0].filter((v) => v > 0)
        : undefined,
      baths: toInt(baths),
      minArea: toInt(minArea),
      maxArea: toInt(maxArea),
      floor: toInt(floor),
      yearBuilt: toInt(yearBuilt),
      energy: energy || undefined,
      condoFeeMin: toInt(condoFeeMin),
      condoFeeMax: toInt(condoFeeMax),
      imiMin: toInt(imiMin),
      imiMax: toInt(imiMax),
      features,
      featured: featuredRaw === "true" ? true : undefined,
      status: status || undefined,
      propertyType: propertyType || undefined,
      offerType: offerType || undefined,
    },
  });
  const listings = results.map((item) => item.listing);
  const total = listings.length;
  return (
    <div className="min-h-screen bg-[#f7f4ef] text-zinc-900">
      <main className="mx-auto flex h-[100dvh] w-full max-w-none flex-col overflow-x-hidden overflow-y-visible px-0 py-0">
        <ListingsHeader />
        <ListingsChatView
          listings={listings}
          total={total}
          initialQuery={query}
          initialSort={sort}
          initialSearchType={searchType}
          parserDebug={intent}
        />
      </main>
    </div>
  );
}
