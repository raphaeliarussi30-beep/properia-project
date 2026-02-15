import { normalizeForCompare } from "@/lib/normalize";
import type { ListingDTO, ParsedSearchQuery } from "./types";

export type CandidateListing = ListingDTO & {
  similarity: number;
  contentHash?: string | null;
};

const computeFeatureScore = (
  listing: ListingDTO,
  must: string[],
  nice: string[]
) => {
  const pool = new Set(
    [...listing.features, ...listing.tags].map((item) => normalizeForCompare(item))
  );
  const mustMatches = must.filter((item) => pool.has(normalizeForCompare(item)));
  const niceMatches = nice.filter((item) => pool.has(normalizeForCompare(item)));
  const mustScore = must.length ? mustMatches.length / must.length : 1;
  const niceScore = nice.length ? niceMatches.length / nice.length : 0;
  return { mustScore, niceScore, hasAllMust: mustMatches.length === must.length };
};

const recencyScore = (createdAt: Date) => {
  const days = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
  if (days <= 7) return 1;
  if (days <= 30) return 0.6;
  if (days <= 90) return 0.3;
  return 0.1;
};

export const rerankListings = (
  listings: CandidateListing[],
  parsed: ParsedSearchQuery
) => {
  const scored = listings
    .map((listing) => {
      const feature = computeFeatureScore(
        listing,
        parsed.mustHaveFeatures,
        parsed.niceToHaveFeatures
      );
      if (!feature.hasAllMust) return null;
      const similarity = Number.isFinite(listing.similarity)
        ? listing.similarity
        : 0;
      const featuredBoost = listing.featured ? 0.08 : 0;
      const typeBoost =
        parsed.filters.propertyType &&
        listing.propertyType?.toLowerCase() === parsed.filters.propertyType
          ? 0.05
          : 0;
      const offerBoost =
        parsed.filters.offerType &&
        listing.offerType?.toLowerCase() === parsed.filters.offerType.toLowerCase()
          ? 0.05
          : 0;
      const recency = recencyScore(listing.createdAt);
      const score =
        similarity * 0.65 +
        feature.mustScore * 0.15 +
        feature.niceScore * 0.05 +
        recency * 0.1 +
        featuredBoost +
        typeBoost +
        offerBoost;
      return { listing, score };
    })
    .filter(Boolean) as Array<{ listing: CandidateListing; score: number }>;

  scored.sort((a, b) => b.score - a.score);

  const deduped = new Map<string, { listing: CandidateListing; score: number }>();
  scored.forEach((entry) => {
    const key = entry.listing.contentHash ?? entry.listing.id;
    const existing = deduped.get(key);
    if (!existing || entry.score > existing.score) {
      deduped.set(key, entry);
    }
  });

  return Array.from(deduped.values()).map((entry) => ({
    ...entry.listing,
    score: entry.score,
  }));
};
