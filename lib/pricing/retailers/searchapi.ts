import type { Listing, Retailer } from "@/lib/pricing/types";

/**
 * SearchAPI (https://www.searchapi.io) returns store search results as JSON.
 * Only the price refresh script calls it; every call uses one request credit.
 */
const ENDPOINT = process.env.SEARCHAPI_ENDPOINT ?? "https://www.searchapi.io/api/v1/search";

/** Thrown when continuing would be pointless: bad key, no credits or rate limited. */
export class SearchApiStop extends Error {}

type OrganicResult = {
  title?: string;
  link?: string;
  extracted_price?: number;
  condition?: string;
};

async function runSearch(
  params: Record<string, string>,
  apiKey: string,
  origin: string,
): Promise<Listing[]> {
  const response = await fetch(`${ENDPOINT}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if ([401, 402, 403, 429].includes(response.status)) {
    const body = (await response.text()).slice(0, 200);
    throw new SearchApiStop(`SearchAPI returned ${response.status}: ${body}`);
  }
  if (!response.ok) throw new Error(`SearchAPI returned ${response.status}`);

  const data = (await response.json()) as { organic_results?: OrganicResult[] };
  return (data.organic_results ?? []).flatMap((result) => {
    const { title, link, extracted_price: price, condition } = result;
    if (!title || !link || typeof price !== "number") return [];
    if (condition && condition.toLowerCase() !== "new") return [];
    return [
      {
        title,
        price,
        url: link.startsWith("/") ? `${origin}${link}` : link,
        // Neither search returns stock status; sold-out items are usually
        // ranked out of the results anyway.
        inStock: true,
      },
    ];
  });
}

export const RETAILERS: Retailer[] = [
  {
    id: "bestbuy",
    name: "Best Buy",
    search: (query, apiKey) =>
      runSearch({ engine: "bestbuy_search", q: query }, apiKey, "https://www.bestbuy.com"),
  },
  {
    id: "amazon",
    name: "Amazon",
    search: (query, apiKey) =>
      runSearch(
        { engine: "amazon_search", q: query, amazon_domain: "amazon.com" },
        apiKey,
        "https://www.amazon.com",
      ),
  },
];
