import { normalizeForCompare, normalizeTextField } from "./normalize";

export const slugify = (value: string) => {
  const normalized = normalizeForCompare(normalizeTextField(value));
  const slug = normalized
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "listing";
};

export async function buildUniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>
) {
  const root = slugify(base);
  if (!(await exists(root))) return root;
  for (let i = 2; i <= 99; i += 1) {
    const candidate = `${root}-${i}`;
    if (!(await exists(candidate))) return candidate;
  }
  return `${root}-${Date.now()}`;
}
