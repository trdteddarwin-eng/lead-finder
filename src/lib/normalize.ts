/**
 * Normalization helpers — cache hits depend on stable keys.
 * Keep these PURE and deterministic.
 */

const STOP_WORDS = new Set(["the", "a", "an", "of", "and", "in"]);

export function normalizeIndustry(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP_WORDS.has(w))
    .join(" ")
    .trim();
}

export function normalizeLocation(input: string): string {
  // "New York, NY" -> "new york ny"; preserves commas-as-spaces.
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s,-]/gu, " ")
    .replace(/[,]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .join(" ")
    .trim();
}

export function normalizeDomain(input: string): string | null {
  if (!input) return null;
  try {
    const withScheme = input.startsWith("http") ? input : `https://${input}`;
    const url = new URL(withScheme);
    return url.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export function searchKey(industry: string, location: string): string {
  return `${normalizeIndustry(industry)}|${normalizeLocation(location)}`;
}
