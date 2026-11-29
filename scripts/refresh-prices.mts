/**
 * Looks up every catalogue part at each store through SearchAPI and saves the
 * cheapest matching listing to data/prices.json.
 *
 *   npm run prices          look up only parts that aren't in the file yet
 *   npm run prices -- --all refresh everything
 *
 * Each lookup uses one SearchAPI request. Progress is saved after every
 * lookup, so if a run stops (hourly limit, no credits) just run it again later.
 */
import { readFile, writeFile } from "node:fs/promises";
import { allPriceSearches } from "../lib/hardware.ts";
import { cheapestMatch, matchesSearch } from "../lib/pricing/match.ts";
import { RETAILERS, SearchApiStop } from "../lib/pricing/retailers/searchapi.ts";
import type { Listing, PriceSnapshot } from "../lib/pricing/types.ts";

const SNAPSHOT = new URL("../data/prices.json", import.meta.url);

const refreshAll = process.argv.includes("--all");
const snapshot = JSON.parse(await readFile(SNAPSHOT, "utf8")) as PriceSnapshot;
const searches = allPriceSearches();

// Drop saved prices that no longer apply: parts that left the catalogue, and
// listings that fail the current matching rules. They get looked up again below.
const current = new Map(searches.map((search) => [search.query, search]));
let pruned = 0;
for (const [query, entries] of Object.entries(snapshot.results)) {
  const search = current.get(query);
  if (!search) {
    console.log(`  removed "${query}" (no longer in the catalogue)`);
    delete snapshot.results[query];
    pruned++;
    continue;
  }
  for (const retailer of RETAILERS) {
    const listing = entries[retailer.id]?.listing;
    if (listing && !matchesSearch(listing.title, search)) {
      console.log(`  re-checking ${retailer.name} "${query}": "${listing.title.slice(0, 60)}" no longer matches`);
      delete entries[retailer.id];
      pruned++;
    }
  }
}
if (pruned > 0) {
  await writeFile(SNAPSHOT, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log("");
}

const todo = searches.flatMap((search) =>
  RETAILERS.filter((retailer) => refreshAll || !snapshot.results[search.query]?.[retailer.id]).map(
    (retailer) => ({ search, retailer }),
  ),
);

if (todo.length === 0) {
  console.log("Every part already has prices. Use `npm run prices -- --all` to refresh them.");
  process.exit(0);
}
console.log(`${todo.length} lookups to run, one SearchAPI request each.\n`);

const apiKey = process.env.SEARCHAPI_API_KEY;
if (!apiKey) {
  console.error("SEARCHAPI_API_KEY is missing. Add it to .env.local (see .env.example).");
  process.exit(1);
}

let done = 0;
for (const { search, retailer } of todo) {
  let listings: Listing[];
  try {
    listings = await retailer.search(search.query, apiKey);
  } catch (error) {
    if (error instanceof SearchApiStop) {
      console.error(`\nStopped: ${error.message}`);
      console.error("Progress is saved. Run `npm run prices` again later to continue.");
      process.exit(1);
    }
    console.warn(`  skipped ${retailer.name} "${search.query}": ${(error as Error).message}`);
    continue;
  }

  const listing = cheapestMatch(listings, search);
  snapshot.results[search.query] ??= {};
  snapshot.results[search.query][retailer.id] = { checkedAt: new Date().toISOString(), listing };
  await writeFile(SNAPSHOT, `${JSON.stringify(snapshot, null, 2)}\n`);

  done++;
  const outcome = listing ? `$${listing.price.toFixed(2)}  ${listing.title.slice(0, 60)}` : "no match";
  console.log(`${String(done).padStart(3)}/${todo.length}  ${retailer.name.padEnd(9)} ${search.query.padEnd(38)} ${outcome}`);
}

console.log(`\nDone. ${done} lookups saved to data/prices.json.`);
