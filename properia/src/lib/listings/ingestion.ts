import { sha256 } from "@/lib/hash";
import {
  normalizeAddressForHash,
  normalizeForCompare,
  normalizeList,
  normalizeLocationForHash,
  normalizeTextField,
  roundCoord,
  summarizeAddressForEmbedding,
} from "@/lib/normalize";

export type ListingPayload = {
  slug?: string | null;
  advertiserId?: string | null;
  organizationId?: string | null;
  title: string;
  location: string;
  address: string;
  price: number;
  details: string;
  description: string;
  rooms: number;
  baths: number;
  area: number;
  yearBuilt?: number | null;
  floor?: number | null;
  condoFee?: number | null;
  imi?: number | null;
  energy?: string | null;
  tags?: string[];
  features?: string[];
  images?: string[];
  latitude: number;
  longitude: number;
  status?: string;
  offerType?: string;
  propertyType?: string | null;
  assignedAgentId?: string | null;
  featured?: boolean;
  isPetFriendly?: boolean;
};

export type NormalizedListing = ListingPayload & {
  tags: string[];
  features: string[];
  images: string[];
  offerType: string;
  status: string;
  featured: boolean;
};

export type ListingFingerprintData = {
  contentHash: string;
  imageHash: string;
  canonicalJson: Record<string, unknown>;
};

const cleanNumber = (value: unknown) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  const raw = String(value).trim();
  if (!raw) return undefined;
  const cleaned = raw.replace(/[^\d.,-]/g, "");
  const hasDot = cleaned.includes(".");
  const hasComma = cleaned.includes(",");
  let normalized = cleaned;
  if (hasDot && hasComma) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (hasDot && !hasComma) {
    normalized = cleaned.replace(/\./g, "");
  } else if (hasComma && !hasDot) {
    normalized = cleaned.replace(/,/g, ".");
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : undefined;
};

const normalizeImages = (images?: string[]) => {
  if (!images?.length) return [];
  const cleaned = images.map((item) => normalizeTextField(item)).filter(Boolean);
  const seen = new Set<string>();
  const unique: string[] = [];
  cleaned.forEach((item) => {
    if (seen.has(item)) return;
    seen.add(item);
    unique.push(item);
  });
  return unique;
};

const priceBand = (price: number) => {
  if (price < 100_000) return "preco ate 100 mil";
  if (price < 200_000) return "preco 100 a 200 mil";
  if (price < 350_000) return "preco 200 a 350 mil";
  if (price < 500_000) return "preco 350 a 500 mil";
  if (price < 1_000_000) return "preco 500 mil a 1 milhao";
  return "preco acima de 1 milhao";
};

export const normalizeListingPayload = (input: ListingPayload): NormalizedListing => {
  return {
    ...input,
    title: normalizeTextField(input.title),
    location: normalizeTextField(input.location),
    address: normalizeTextField(input.address),
    details: normalizeTextField(input.details),
    description: normalizeTextField(input.description),
    energy: input.energy ? normalizeTextField(input.energy) : undefined,
    offerType: normalizeTextField(input.offerType ?? "Oferta privada"),
    status: normalizeTextField(input.status ?? "ACTIVE"),
    propertyType: input.propertyType ? normalizeTextField(input.propertyType) : undefined,
    tags: normalizeList(input.tags, { lowercase: true }),
    features: normalizeList(input.features, { lowercase: true }),
    images: normalizeImages(input.images),
    featured: Boolean(input.featured),
    isPetFriendly: Boolean(input.isPetFriendly),
    rooms: cleanNumber(input.rooms) ?? 0,
    baths: cleanNumber(input.baths) ?? 0,
    area: cleanNumber(input.area) ?? 0,
    price: cleanNumber(input.price) ?? 0,
    yearBuilt: cleanNumber(input.yearBuilt),
    floor: cleanNumber(input.floor),
    condoFee: cleanNumber(input.condoFee),
    imi: cleanNumber(input.imi),
    latitude: cleanNumber(input.latitude) ?? 0,
    longitude: cleanNumber(input.longitude) ?? 0,
  };
};

export const buildEmbeddingText = (listing: NormalizedListing) => {
  const parts: string[] = [];
  const push = (value?: string) => {
    if (!value) return;
    if (parts.includes(value)) return;
    parts.push(value);
  };
  push(`Titulo: ${listing.title}`);
  if (listing.propertyType) push(`Tipo: ${listing.propertyType}`);
  if (listing.offerType) push(`Oferta: ${listing.offerType}`);
  push(`Localizacao: ${listing.location}`);
  const safeAddress = summarizeAddressForEmbedding(listing.address);
  if (safeAddress) push(`Endereco: ${safeAddress}`);
  const rooms = listing.rooms ? `T${listing.rooms}` : undefined;
  const baths = listing.baths ? `${listing.baths} banhos` : undefined;
  const area = listing.area ? `${listing.area} m2` : undefined;
  const details = [rooms, baths, area].filter(Boolean).join(", ");
  if (details) push(`Detalhes: ${details}`);
  if (listing.floor !== undefined && listing.floor !== null) {
    push(`Piso: ${listing.floor}`);
  }
  if (listing.yearBuilt) push(`Ano: ${listing.yearBuilt}`);
  if (listing.price) {
    push(`Preco: ${listing.price}`);
    push(`Faixa: ${priceBand(listing.price)}`);
  }
  if (listing.energy) push(`Energia: ${listing.energy}`);
  if (listing.condoFee) push(`Condominio: ${listing.condoFee}`);
  if (listing.imi) push(`IMI: ${listing.imi}`);
  if (listing.features.length) {
    push(`Features: ${listing.features.slice(0, 10).join(", ")}`);
  }
  if (listing.tags.length) {
    push(`Tags: ${listing.tags.slice(0, 10).join(", ")}`);
  }
  const raw = parts.join(". ");
  const finalText = raw.replace(/\s+/g, " ").slice(0, 1700);
  return { raw, text: finalText };
};

export const buildListingFingerprint = (
  listing: NormalizedListing,
  embeddingTextRaw: string,
  embeddingTextFinal: string
): ListingFingerprintData => {
  const canonical = {
    title: normalizeForCompare(listing.title),
    location: normalizeLocationForHash(listing.location),
    address: normalizeAddressForHash(listing.address),
    price: listing.price,
    rooms: listing.rooms,
    baths: listing.baths,
    area: listing.area,
    yearBuilt: listing.yearBuilt ?? null,
    floor: listing.floor ?? null,
    condoFee: listing.condoFee ?? null,
    imi: listing.imi ?? null,
    energy: listing.energy ? normalizeForCompare(listing.energy) : null,
    offerType: listing.offerType ? normalizeForCompare(listing.offerType) : null,
    propertyType: listing.propertyType
      ? normalizeForCompare(listing.propertyType)
      : null,
    tags: [...listing.tags].sort(),
    features: [...listing.features].sort(),
    latitude: roundCoord(listing.latitude),
    longitude: roundCoord(listing.longitude),
  };

  const contentHash = sha256(JSON.stringify(canonical));
  const imageHash = sha256(JSON.stringify([...listing.images].sort()));
  const canonicalJson = {
    canonical,
    aiEmbeddingText_raw: embeddingTextRaw,
    aiEmbeddingText: embeddingTextFinal,
  };
  return { contentHash, imageHash, canonicalJson };
};
