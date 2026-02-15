export type SearchMode = "hard" | "hybrid" | "semantic" | "auto";

export type ConfidenceValue<T> = {
  value?: T;
  confidence: number;
};

export type RangeValue = {
  min?: number;
  max?: number;
  confidence: number;
};

export type ExactRangeValue = RangeValue & {
  exact?: number;
};

export type SearchIntent = {
  rawQuery: string;
  searchModeHint: "hard" | "hybrid" | "semantic" | "auto";
  hardFilters: {
    status?: string;
    location?: { text: string; confidence: number };
    propertyType?: ConfidenceValue<string>;
    offerType?: ConfidenceValue<string>;
    price?: RangeValue;
    condoFee?: RangeValue;
    imi?: RangeValue;
    rooms?: ExactRangeValue;
    baths?: ExactRangeValue;
    area?: RangeValue;
    floor?: ExactRangeValue;
    yearBuilt?: RangeValue;
    energy?: { values?: string[]; confidence: number };
    features?: { values?: string[]; confidence: number };
    featured?: ConfidenceValue<boolean>;
  };
  softPreferences: Array<{ key: string; value: string; weight: number }>;
  semanticQuery: string;
  mustNot: Array<{ key: string; value: string }>;
  debug: { notes: string[]; raw?: unknown };
};

import type { ListingView } from "@/types/listings";

export type SearchResult = {
  listing: ListingView;
  matchScore: number;
  semanticScore: number;
  vectorScore?: number | null;
  hardScore: number;
  intentMatchScore?: number;
  poiSemanticScore?: number;
  poiMatches?: string[];
  poiMatchesByCategory?: Record<string, Array<{ name: string; distance: number }>>;
  reasons: string[];
  explanationLabel: string;
  explanationDetail: string;
};
