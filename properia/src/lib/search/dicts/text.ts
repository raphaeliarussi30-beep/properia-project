export const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export const normalizeSpaces = (value: string) =>
  value.replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
