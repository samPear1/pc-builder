import type { Part } from "@/lib/hardware";
import type {
  Offer,
  PartPrice,
  PriceMap,
  PriceSnapshot,
  RetailerId,
} from "@/lib/pricing/types";
import snapshotJson from "@/data/prices.json";

/**
 * Prices come from data/prices.json, written by `npm run prices`. Reading a
 * snapshot keeps pages fast and keeps the SearchAPI key off the server.
 */
const snapshot = snapshotJson as unknown as PriceSnapshot;

const RETAILER_NAMES: Record<RetailerId, string> = {
  bestbuy: "Best Buy",
  amazon: "Amazon",
};

const DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function priceFor(part: Part): PartPrice {
  if (part.includedWith) return { status: "included", includedWith: part.includedWith };
  const entries = part.search ? snapshot.results[part.search.query] : undefined;
  if (!entries || Object.keys(entries).length === 0) return { status: "unconfigured" };

  const offers: Offer[] = [];
  for (const [retailer, entry] of Object.entries(entries)) {
    if (!entry?.listing) continue;
    offers.push({
      ...entry.listing,
      retailer: retailer as RetailerId,
      retailerName: RETAILER_NAMES[retailer as RetailerId] ?? retailer,
      checkedOn: DATE.format(new Date(entry.checkedAt)),
    });
  }
  offers.sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.price - b.price);
  return offers.length > 0
    ? { status: "found", best: offers[0], others: offers.slice(1) }
    : { status: "missing" };
}

/** Lowest known price for each part, keyed by part id. */
export async function getPartPrices(parts: Part[]): Promise<PriceMap> {
  return Object.fromEntries(parts.map((part) => [part.id, priceFor(part)]));
}
