import { cacheLife } from "next/cache";

const STORE = "https://store.steampowered.com";

export type SteamSearchResult = {
  id: number;
  name: string;
  image: string;
};

export type Requirements = {
  os?: string;
  processor?: string;
  memory?: string;
  graphics?: string;
  storage?: string;
  directx?: string;
};

export type GameDetails = {
  appId: number;
  name: string;
  shortDescription: string;
  headerImage: string;
  developers: string[];
  genres: string[];
  releaseDate: string;
  requirements: {
    minimum: Requirements | null;
    recommended: Requirements | null;
  };
};

type StoreSearchResponse = {
  items?: { type: string; id: number; name: string; tiny_image: string }[];
};

type AppDetailsResponse = Record<
  string,
  {
    success: boolean;
    data?: {
      name: string;
      short_description?: string;
      header_image?: string;
      developers?: string[];
      genres?: { id: string; description: string }[];
      release_date?: { coming_soon: boolean; date: string };
      pc_requirements?: { minimum?: string; recommended?: string } | [];
    };
  }
>;

export async function searchSteamGames(
  term: string,
): Promise<SteamSearchResult[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });

  const url = `${STORE}/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=US`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`Steam search failed with ${res.status}`);

  const json = (await res.json()) as StoreSearchResponse;
  return (json.items ?? [])
    .filter((item) => item.type === "app")
    .map((item) => ({ id: item.id, name: item.name, image: item.tiny_image }));
}

/**
 * Returns null when Steam reports the app as unknown. Network and HTTP errors
 * throw instead, so a transient outage is never cached as "game not found".
 */
export async function getGameDetails(
  appId: number,
): Promise<GameDetails | null> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 604800 });

  const url = `${STORE}/api/appdetails?appids=${appId}&cc=us&l=english`;
  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`Steam app details failed with ${res.status}`);

  const json = (await res.json()) as AppDetailsResponse | null;
  const entry = json?.[String(appId)];
  if (!entry?.success || !entry.data) return null;

  const data = entry.data;
  const pc = Array.isArray(data.pc_requirements)
    ? undefined
    : data.pc_requirements;

  return {
    appId,
    name: data.name,
    shortDescription: decodeEntities(stripTags(data.short_description ?? "")),
    headerImage: data.header_image ?? "",
    developers: data.developers ?? [],
    genres: (data.genres ?? []).map((g) => g.description),
    releaseDate: data.release_date?.date ?? "",
    requirements: {
      minimum: pc?.minimum ? parseRequirements(pc.minimum) : null,
      recommended: pc?.recommended ? parseRequirements(pc.recommended) : null,
    },
  };
}

const LABELS: [RegExp, keyof Requirements][] = [
  [/^(os|operating system|os version)/, "os"],
  [/^(processor|cpu)/, "processor"],
  [/^(memory|ram|system memory|system ram)/, "memory"],
  [/^(graphics|video card|video|gpu|graphics card|video memory)/, "graphics"],
  [
    /^(storage|hard drive|hard disk|disk space|free disk space|hdd|ssd|hard disk space|disk)/,
    "storage",
  ],
  [/^(directx|direct x|dx)/, "directx"],
];

function mapLabel(label: string): keyof Requirements | null {
  const normalized = label.toLowerCase().replace(/\s+/g, " ").trim();
  for (const [pattern, key] of LABELS) {
    if (pattern.test(normalized)) return key;
  }
  return null;
}

/** Parses Steam's pc_requirements HTML (`<strong>Label:</strong> value` pairs). */
export function parseRequirements(html: string): Requirements | null {
  const result: Requirements = {};
  const pattern =
    /<strong>\s*([^<]+?)\s*:?\s*<\/strong>\s*:?([\s\S]*?)(?=<strong>|$)/gi;

  for (const match of html.matchAll(pattern)) {
    const key = mapLabel(match[1].replace(/:$/, ""));
    if (!key || result[key]) continue;
    const value = decodeEntities(stripTags(match[2])).replace(/\s+/g, " ").trim();
    if (value) result[key] = value;
  }

  return Object.keys(result).length > 0 ? result : null;
}

function stripTags(html: string): string {
  return html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, " ");
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  reg: "®",
  trade: "™",
  copy: "©",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
};

export function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => safeFromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      safeFromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&([a-z]+);/gi, (whole, name: string) =>
      NAMED_ENTITIES[name.toLowerCase()] ?? whole,
    )
    .trim();
}

function safeFromCodePoint(code: number): string {
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}
