import type { PriceSearch } from "@/lib/hardware";
import type { Listing } from "@/lib/pricing/types";

/** Listings that are never a new, standalone part. */
const ALWAYS_EXCLUDE = [
  "refurbished",
  "renewed",
  "used",
  "open box",
  "pre owned",
  "gaming laptop",
  "gaming desktop",
  "gaming pc",
  "prebuilt",
  "replacement",
  // Accessories whose titles name the part they fit.
  "bracket",
  "riser",
  "backplate",
  "water block",
  "waterblock",
];

/**
 * Lowercases a title and splits it into words, gluing units onto numbers so
 * "16 GB" and "16GB" both become "16gb", "650 Watt" becomes "650w" and
 * "6000MHz" becomes "6000".
 */
export function titleWords(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/(\d)\s*(gb|tb)\b/g, "$1$2")
    .replace(/(\d)\s*(?:w|watts?)\b/g, "$1w")
    .replace(/(\d)\s*mhz\b/g, "$1")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function containsPhrase(words: string[], phrase: string): boolean {
  const target = phrase.split(" ");
  for (let i = 0; i + target.length <= words.length; i++) {
    if (target.every((word, j) => words[i + j] === word)) return true;
  }
  return false;
}

export function matchesSearch(title: string, search: PriceSearch): boolean {
  const words = titleWords(title);
  const included = search.include.every((entry) =>
    Array.isArray(entry)
      ? entry.some((word) => containsPhrase(words, word))
      : containsPhrase(words, entry),
  );
  if (!included) return false;
  const excluded = [...ALWAYS_EXCLUDE, ...(search.exclude ?? [])];
  return !excluded.some((phrase) => containsPhrase(words, phrase));
}

/** Cheapest in-stock listing that matches, falling back to out-of-stock ones. */
export function cheapestMatch(listings: Listing[], search: PriceSearch): Listing | null {
  const matches = listings
    .filter((listing) => listing.price > 0 && matchesSearch(listing.title, search))
    .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.price - b.price);
  return matches[0] ?? null;
}
