export type ParsedSearchQuery = {
  filters: {
    location?: string;
    priceMin?: number;
    priceMax?: number;
    rooms?: number;
    baths?: number;
    areaMin?: number;
    areaMax?: number;
    offerType?: string;
    propertyType?: string;
    status: "ACTIVE";
  };
  semanticText: string;
  mustHaveFeatures: string[];
  niceToHaveFeatures: string[];
  sort: "relevance" | "price_asc" | "price_desc" | "newest";
  debug: {
    extractedTokens: Record<string, unknown>;
  };
};

export type ListingDTO = {
  id: string;
  slug: string | null;
  title: string;
  location: string;
  address: string;
  price: number;
  details: string;
  description: string;
  rooms: number;
  baths: number;
  area: number;
  yearBuilt: number | null;
  floor: number | null;
  condoFee: number | null;
  imi: number | null;
  energy: string | null;
  tags: string[];
  features: string[];
  images: string[];
  latitude: number;
  longitude: number;
  status: string;
  offerType: string;
  propertyType: string | null;
  featured: boolean;
  viewCount: number;
  createdAt: Date;
};
