export type ListingView = {
  id: string;
  slug?: string | null;
  advertiserId?: string | null;
  title: string;
  location: string;
  address: string;
  price: string;
  status?: string;
  offerType?: string;
  featured?: boolean;
  matchScore?: number;
  semanticScore?: number;
  hardScore?: number;
  reasons?: string[];
  explanationLabel?: string;
  explanationDetail?: string;
  isFavorited?: boolean;
  viewCount?: number;
  propertyType?: string | null;
  floor?: number | null;
  details: string;
  description: string;
  aiEmbeddingText?: string | null;
  images: string[];
  tags: string[];
  features: string[];
  coordinates: [number, number];
  condoFee?: string | null;
  imi?: string | null;
  energy?: string | null;
  yearBuilt?: number | null;
  agent?: {
    name: string;
    phone: string;
    responseTime: string;
    image?: string | null;
  };
  availability?: {
    start: string;
    end: string;
    duration: number;
  };
  organization?: {
    name: string;
    logoUrl?: string | null;
  };
  priceHistory?: Array<{
    price: number;
    createdAt: string;
  }>;
  signals?: {
    v: number;
    r: number;
    nr: number;
    m: number;
    b: number;
    k: number;
    ba: number;
    os: number;
    iq: number;
    c: number;
  } | null;
  poiSummary?: {
    v: number;
    mt: number;
    sc: number;
    sp: number;
    pk1: number;
    rs1: number;
  } | null;
  poiMatches?: string[];
  poiMatchesByCategory?: Record<string, Array<{ name: string; distance: number }>>;
  coverage?: {
    matched: Array<{ key: string; label: string }>;
    missing: Array<{ key: string; label: string; reason: "not_available" | "not_matched" }>;
    matchLevel: "strong" | "partial" | "explore";
    matchScore: number;
    chipsPositive: Array<{ label: string }>;
    chipsNeutral: Array<{ label: string }>;
  } | null;
};
