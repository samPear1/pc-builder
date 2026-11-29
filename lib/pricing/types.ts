export type RetailerId = "bestbuy" | "amazon";

/** One product listing returned by a retailer search. */
export type Listing = {
  title: string;
  /** Current price in US dollars. */
  price: number;
  url: string;
  inStock: boolean;
};

export type Offer = Listing & {
  retailer: RetailerId;
  retailerName: string;
  /** When the price was checked, e.g. "Nov 29, 2026". */
  checkedOn: string;
};

/** A store the refresh script can search. */
export type Retailer = {
  id: RetailerId;
  name: string;
  /** Returns raw listings for a keyword search. Throws on HTTP or network errors. */
  search: (query: string, apiKey: string) => Promise<Listing[]>;
};

/** The result of one store lookup; `listing` is null when nothing matched. */
export type SnapshotEntry = { checkedAt: string; listing: Listing | null };

/** Contents of data/prices.json: store results keyed by `PriceSearch.query`. */
export type PriceSnapshot = {
  results: Record<string, Partial<Record<RetailerId, SnapshotEntry>>>;
};

export type PartPrice =
  /** Comes with another part, so there's nothing to buy. */
  | { status: "included"; includedWith: string }
  /** Cheapest matching offer, plus the best offer from every other store. */
  | { status: "found"; best: Offer; others: Offer[] }
  /** Stores were checked but none had a matching listing. */
  | { status: "missing" }
  /** This part hasn't been looked up yet. */
  | { status: "unconfigured" };

/** Prices keyed by `Part.id`. */
export type PriceMap = Record<string, PartPrice>;
