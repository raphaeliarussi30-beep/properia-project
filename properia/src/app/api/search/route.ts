import { prisma } from "@/lib/prisma";
import { sha256 } from "@/lib/hash";
import { getJson, setJson } from "@/lib/cache/redis";
import { LocalStubEmbeddingProvider } from "@/lib/embedding/provider";
import { logEvent } from "@/lib/logging/elk";
import { parseSearchQuery } from "@/lib/search/parser";
import { rerankListings } from "@/lib/search/rerank";
import type { ListingDTO, ParsedSearchQuery } from "@/lib/search/types";
import { normalizeForCompare } from "@/lib/normalize";

const clampPageSize = (value: number) => Math.min(Math.max(value, 1), 50);

const toDate = (value: unknown) =>
  value instanceof Date ? value : new Date(value as string);

const mapListingRow = (row: any): ListingDTO & { similarity: number; contentHash?: string | null } => {
  return {
    id: row.id,
    slug: row.slug ?? null,
    title: row.title,
    location: row.location,
    address: row.address,
    price: Number(row.price),
    details: row.details,
    description: row.description,
    rooms: Number(row.rooms),
    baths: Number(row.baths),
    area: Number(row.area),
    yearBuilt: row.yearBuilt === null ? null : Number(row.yearBuilt),
    floor: row.floor === null ? null : Number(row.floor),
    condoFee: row.condoFee === null ? null : Number(row.condoFee),
    imi: row.imi === null ? null : Number(row.imi),
    energy: row.energy ?? null,
    tags: row.tags ?? [],
    features: row.features ?? [],
    images: row.images ?? [],
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    status: row.status,
    offerType: row.offerType,
    propertyType: row.propertyType ?? null,
    featured: Boolean(row.featured),
    viewCount: Number(row.viewCount),
    createdAt: toDate(row.createdAt),
    similarity: Number(row.similarity ?? 0),
    contentHash: row.contentHash ?? null,
  };
};

const buildWhereClauses = (parsed: ParsedSearchQuery, params: unknown[]) => {
  const where: string[] = [];
  const pushParam = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  where.push(`l."status" = 'ACTIVE'`);

  if (parsed.filters.location) {
    const param = pushParam(`%${parsed.filters.location}%`);
    where.push(`(l."location" ILIKE ${param} OR l."address" ILIKE ${param})`);
  }
  if (parsed.filters.priceMin !== undefined) {
    const param = pushParam(parsed.filters.priceMin);
    where.push(`l."price" >= ${param}`);
  }
  if (parsed.filters.priceMax !== undefined) {
    const param = pushParam(parsed.filters.priceMax);
    where.push(`l."price" <= ${param}`);
  }
  if (parsed.filters.rooms !== undefined) {
    const param = pushParam(parsed.filters.rooms);
    where.push(`l."rooms" = ${param}`);
  }
  if (parsed.filters.baths !== undefined) {
    const param = pushParam(parsed.filters.baths);
    where.push(`l."baths" = ${param}`);
  }
  if (parsed.filters.areaMin !== undefined) {
    const param = pushParam(parsed.filters.areaMin);
    where.push(`l."area" >= ${param}`);
  }
  if (parsed.filters.areaMax !== undefined) {
    const param = pushParam(parsed.filters.areaMax);
    where.push(`l."area" <= ${param}`);
  }
  if (parsed.filters.offerType) {
    const param = pushParam(parsed.filters.offerType);
    where.push(`l."offerType" = ${param}`);
  }
  if (parsed.filters.propertyType) {
    const param = pushParam(parsed.filters.propertyType);
    where.push(`l."propertyType" = ${param}`);
  }
  if (parsed.mustHaveFeatures.length) {
    const param = pushParam(parsed.mustHaveFeatures);
    where.push(
      `((l."features" @> ${param}::text[]) OR (l."tags" @> ${param}::text[]))`
    );
  }

  return where.length ? `WHERE ${where.join(" AND ")}` : "";
};

const fetchCandidates = async (
  parsed: ParsedSearchQuery,
  embedding: number[] | null,
  topK: number
) => {
  const params: unknown[] = [];
  const whereClause = buildWhereClauses(parsed, params);

  if (embedding) {
    const vectorLiteral = `[${embedding.join(",")}]`;
    params.unshift(vectorLiteral);
    const vectorParam = "$1";
    const limitParam = `$${params.length + 1}`;
    params.push(topK);

    const sql = `
      SELECT l.*, fp."contentHash", (1 - (e."embedding" <=> ${vectorParam}::vector)) AS similarity
      FROM "Listing" l
      JOIN "ListingEmbedding" e ON e."listingId" = l.id
      LEFT JOIN "ListingFingerprint" fp ON fp."listingId" = l.id
      ${whereClause}
      ORDER BY e."embedding" <=> ${vectorParam}::vector
      LIMIT ${limitParam}
    `;

    const rows = await prisma.$queryRawUnsafe<any[]>(sql, ...params);
    return rows.map(mapListingRow);
  }

  const limitParam = `$${params.length + 1}`;
  params.push(topK);
  const sql = `
    SELECT l.*, fp."contentHash", 0.2 AS similarity
    FROM "Listing" l
    LEFT JOIN "ListingFingerprint" fp ON fp."listingId" = l.id
    ${whereClause}
    ORDER BY l."featured" DESC, l."createdAt" DESC
    LIMIT ${limitParam}
  `;
  const rows = await prisma.$queryRawUnsafe<any[]>(sql, ...params);
  return rows.map(mapListingRow);
};

const applySort = (
  listings: Array<ListingDTO & { score?: number }>,
  sort: ParsedSearchQuery["sort"]
) => {
  if (sort === "price_asc") {
    return [...listings].sort((a, b) => a.price - b.price);
  }
  if (sort === "price_desc") {
    return [...listings].sort((a, b) => b.price - a.price);
  }
  if (sort === "newest") {
    return [...listings].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }
  return listings;
};

export async function GET(request: Request) {
  const startedAt = Date.now();
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const pageSize = clampPageSize(Number(searchParams.get("pageSize") ?? 12));
  const sortOverride = searchParams.get("sort") as
    | "relevance"
    | "price_asc"
    | "price_desc"
    | "newest"
    | null;

  if (!q || q.length < 2) {
    const fallback = await prisma.listing.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: pageSize,
    });
    return Response.json({
      parsed: null,
      results: fallback,
      page,
      pageSize,
      total: fallback.length,
    });
  }

  const parsed = parseSearchQuery(q);
  if (sortOverride) parsed.sort = sortOverride;

  const cacheKey = sha256(
    JSON.stringify({ parsed, page, pageSize })
  );
  const cached = await getJson<any>(`search:${cacheKey}`);
  if (cached) {
    return Response.json(cached);
  }

  const semanticText = parsed.semanticText;
  let embedding: number[] | null = null;
  if (semanticText) {
    const embKey = sha256(normalizeForCompare(semanticText));
    embedding = await getJson<number[]>(`emb:${embKey}`);
    if (!embedding) {
      const provider = new LocalStubEmbeddingProvider();
      embedding = await provider.embed(semanticText);
      await setJson(`emb:${embKey}`, embedding, 600);
    }
  }

  const topK = 200;
  const candidates = await fetchCandidates(parsed, embedding, topK);
  const reranked = rerankListings(candidates, parsed);
  const sorted = applySort(reranked, parsed.sort);
  const start = (page - 1) * pageSize;
  const paged = sorted.slice(start, start + pageSize);

  const response = {
    parsed,
    results: paged,
    page,
    pageSize,
    total: sorted.length,
    hasMore: start + pageSize < sorted.length,
  };

  await setJson(`search:${cacheKey}`, response, 120);

  logEvent({
    event: "search",
    q,
    parsedFilters: parsed.filters,
    semanticText: parsed.semanticText,
    latencyMs: Date.now() - startedAt,
    resultCount: paged.length,
    topIds: paged.slice(0, 5).map((item) => item.id),
    userAgent: request.headers.get("user-agent") ?? undefined,
    ip: request.headers.get("x-forwarded-for") ?? undefined,
  });

  return Response.json(response);
}
