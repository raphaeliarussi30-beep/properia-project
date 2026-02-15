export type NormalizeOptions = {
  lowercase?: boolean;
  keepPunctuation?: boolean;
};

export const normalizeUnicode = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();

export const normalizePunctuation = (value: string) =>
  value.replace(/([!?.,;:])\1+/g, "$1");

export const stripDiacritics = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const normalizeForCompare = (value: string) =>
  stripDiacritics(normalizeUnicode(value).toLowerCase());

export const normalizeTextField = (value: string) =>
  normalizePunctuation(normalizeUnicode(value));

export const normalizeList = (
  values: string[] | undefined | null,
  options: NormalizeOptions = {}
) => {
  if (!values?.length) return [];
  const cleaned = values
    .map((item) => normalizeTextField(item))
    .map((item) => (options.lowercase ? item.toLowerCase() : item))
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(cleaned));
};

export const roundCoord = (value: number, decimals = 5) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

export const summarizeAddressForEmbedding = (address?: string) => {
  if (!address) return undefined;
  const cleaned = normalizeTextField(address);
  if (!cleaned) return undefined;
  const noNumbers = cleaned.replace(/\d+/g, "").replace(/\s+/g, " ").trim();
  if (noNumbers.length >= 4) return noNumbers;
  return cleaned.length > 6 ? cleaned : undefined;
};

export const normalizeLocationForHash = (value?: string) =>
  value ? normalizeForCompare(value) : "";

export const normalizeAddressForHash = (value?: string) =>
  value ? normalizeForCompare(value) : "";

export const normalizeFilePath = (value?: string) =>
  value ? value.trim() : "";
