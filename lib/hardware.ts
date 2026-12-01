// Relative imports (not "@/") because scripts/refresh-prices.mts loads this file with plain Node.
import type { Requirements } from "./steam.ts";
import { estimatePerformance, type GameDemand, type PerformanceEstimate } from "./performance.ts";

/* -------------------------------------------------------------------------- */
/*  Public types                                                              */
/* -------------------------------------------------------------------------- */

export type TierId = "minimum" | "recommended" | "headroom";

export type PartCategory =
  | "Graphics"
  | "Processor"
  | "Motherboard"
  | "Memory"
  | "Storage"
  | "Power supply"
  | "Cooling"
  | "Case";

/**
 * How to find a part in retailer listings. `query` is the keyword search sent
 * to the store; a listing only counts when every `include` entry appears as a
 * whole word in its title (an array means any one of those words) and no
 * `exclude` word does.
 */
export type PriceSearch = {
  query: string;
  include: (string | string[])[];
  exclude?: string[];
};

export type Part = {
  id: string;
  category: PartCategory;
  name: string;
  note: string;
  alternative?: string;
  /** Retailer search for this part; absent when it isn't bought separately. */
  search?: PriceSearch;
  /** Set when the part comes bundled with another one, e.g. a stock cooler. */
  includedWith?: string;
};

export type Build = {
  tier: TierId;
  /** Tab label. */
  label: string;
  /** Build name shown in the summary banner. */
  name: string;
  target: string;
  summary: string;
  parts: Part[];
  /** Estimated frame rates for this build in the game. */
  performance: PerformanceEstimate;
};

/* -------------------------------------------------------------------------- */
/*  Requirement parsing                                                       */
/* -------------------------------------------------------------------------- */

const OPTION_SPLIT = /\s+or\s+|\/|,|\||;|equivalent/i;

type Option = { raw: string; normalized: string };

function normalize(text: string): string {
  return text
    .replace(/[®™]|\((r|tm)\)/gi, "")
    .toLowerCase()
    .replace(/radeon\s+graphics/g, "integrated graphics")
    .replace(/\bcore\s*(i[3579])[\s-]*/g, "$1-")
    .replace(/\b(nvidia|amd|ati|geforce|radeon|intel)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitOptions(text: string): Option[] {
  return text
    .split(OPTION_SPLIT)
    .map((raw) => raw.replace(/[®™]/g, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((raw) => ({ raw, normalized: normalize(raw) }));
}

type LevelMatch = { level: number; quote: string };

/** Picks the easiest (lowest-level) option that a classifier recognises. */
function easiestOption(
  text: string | undefined,
  classify: (normalized: string) => number | null,
): LevelMatch | null {
  if (!text) return null;
  let best: LevelMatch | null = null;
  for (const option of splitOptions(text)) {
    const level = classify(option.normalized);
    if (level === null) continue;
    if (!best || level < best.level) best = { level, quote: option.raw };
  }
  return best;
}

function firstMatch(table: [RegExp, number][], text: string): number | null {
  for (const [pattern, level] of table) {
    if (pattern.test(text)) return level;
  }
  return null;
}

/* GPU levels: 0 = integrated graphics is enough … 7 = flagship.
   Ordered high to low so stronger variants (Ti, XT, Super) win first. */
const GPU_TABLE: [RegExp, number][] = [
  // 7
  [/rtx\s?(5090|5080|4090|4080)/, 7],
  [/rx\s?7900\s?xtx/, 7],
  // 6
  [/rtx\s?(5070|4070|3090|3080)/, 6],
  [/rx\s?(9070|7900|7800)/, 6],
  [/rx\s?(6950|6900|6800)\s?xt/, 6],
  // 5
  [/rtx\s?5060\s?ti/, 5],
  [/rtx\s?2080\s?ti/, 5],
  [/rtx\s?3070/, 5],
  [/titan\s?rtx/, 5],
  [/rx\s?(6800|7700|9060)\b/, 5],
  // 4
  [/rtx\s?5060/, 4],
  [/rtx\s?(4060|3060)\s?ti/, 4],
  [/rtx\s?2080/, 4],
  [/rx\s?7600\s?xt/, 4],
  [/rx\s?(6700|6750)/, 4],
  [/arc\s?b580/, 4],
  // 3
  [/rtx\s?(5050|4060|3060|2070|2060)/, 3],
  [/gtx\s?1080/, 3],
  [/titan\s?xp/, 3],
  [/rx\s?(7600|6650|6600|5700|5600)/, 3],
  [/arc\s?(b570|a770|a750|a580)/, 3],
  [/vega\s?(56|64)/, 3],
  // 2
  [/rtx\s?(3050|2050)/, 2],
  [/gtx\s?(1070|1660|1060|980)/, 2],
  [/titan\s?x\b/, 2],
  [/rx\s?(590|580|570|480|470|5500)/, 2],
  [/r9\s?(390|fury|nano)/, 2],
  // 1
  [/gtx\s?(1650|1630|1050|970|960|950|780|770|760|690|680|670|660)/, 1],
  [/gtx\s?titan/, 1],
  [/arc\s?a(380|310)/, 1],
  [/rx\s?(6500|6400|560|550|460|5300)/, 1],
  [/r9\s?(380|370|290|285|280|270)/, 1],
  [/r7\s?(370|360|265|260)/, 1],
  [/hd\s?(7970|7950|7870|7850|8970|8950)/, 1],
  // 0
  [/\bgtx\s?(750|650|5\d0|4\d0|2\d0)\b/, 0],
  [/\bgts?\s?\d{3,4}/, 0],
  [/\b[89]\d00\s?(gt|gs|gts|gtx)\b/, 0],
  [/\b(hd|uhd)\s?(graphics|\d{3,4})/, 0],
  [/iris|integrated|onboard|vega\s?\d{1,2}\b/, 0],
  [/r7\s?(250|240)|\br5\s?\d{3}/, 0],
];

function classifyGpu(text: string): number | null {
  return firstMatch(GPU_TABLE, text);
}

/** Parses a size like "6 GB", "512MB" or "1.5 TB" into GB. */
function parseSizeGb(text: string | undefined): number | null {
  if (!text) return null;
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(tb|gb|mb|g)\b/i);
  if (!match) return null;
  const value = parseFloat(match[1].replace(",", "."));
  const unit = match[2].toLowerCase();
  if (unit === "tb") return value * 1024;
  if (unit === "mb") return value / 1024;
  return value;
}

/** The smallest VRAM amount mentioned across the listed graphics options. */
function requiredVramGb(text: string | undefined): number | null {
  if (!text) return null;
  let min: number | null = null;
  for (const option of splitOptions(text)) {
    const size = parseSizeGb(option.normalized);
    if (size !== null && size <= 48 && (min === null || size < min)) min = size;
  }
  return min;
}

function levelFromVram(gb: number): number {
  if (gb <= 1) return 0;
  if (gb <= 4) return 1;
  if (gb <= 6) return 2;
  if (gb <= 8) return 3;
  if (gb <= 12) return 4;
  if (gb <= 16) return 5;
  return 6;
}

/* CPU levels: 0 = anything modern … 4 = top gaming class. */
function intelLevel(tier: number, gen: number): number {
  if (gen <= 3) return 0;
  if (gen <= 5) return tier >= 7 ? 1 : 0;
  if (gen <= 7) return tier >= 5 ? 1 : 0;
  if (gen <= 9) return tier >= 7 ? 2 : 1;
  if (gen <= 11) return tier >= 9 ? 3 : tier >= 5 ? 2 : 1;
  if (gen === 12) return tier >= 7 ? 3 : tier >= 5 ? 2 : 1;
  return tier >= 9 ? 4 : tier >= 5 ? 3 : 2;
}

function ryzenLevel(tier: number, series: number, x3d: boolean): number {
  if (series <= 2) return tier >= 5 ? 1 : 0;
  if (series <= 4) return tier >= 7 ? 2 : 1;
  if (series <= 6) {
    if (x3d) return 3;
    return tier >= 9 ? 3 : tier >= 5 ? 2 : 1;
  }
  if (x3d) return 4;
  return tier >= 9 ? 4 : 3;
}

function classifyCpu(text: string): number | null {
  const intel = text.match(/\bi([3579])[\s-]?(\d{3,5})/);
  if (intel) {
    const digits = intel[2];
    const gen =
      digits.length === 5
        ? Number(digits.slice(0, 2))
        : digits.length === 4
          ? Number(digits[0])
          : 1;
    return intelLevel(Number(intel[1]), gen);
  }

  const intelGen = text.match(/\bi([3579])-?\s*(\d{1,2})(?:st|nd|rd|th)\s*gen/);
  if (intelGen) return intelLevel(Number(intelGen[1]), Number(intelGen[2]));

  const ultra = text.match(/\bultra\s?([579])\b/);
  if (ultra) return ultra[1] === "9" ? 4 : 3;

  const ryzen = text.match(/(?:ryzen\s?|\br)([3579])\s?(\d)\d{3}\w*?(x3d)?\b/);
  if (ryzen) {
    return ryzenLevel(Number(ryzen[1]), Number(ryzen[2]), Boolean(ryzen[3]));
  }

  // Bare "i5" / "i7" without a model number.
  const bareIntel = text.match(/\bi([3579])\b/);
  if (bareIntel) return Number(bareIntel[1]) >= 7 ? 1 : 0;

  if (
    /core\s?2|athlon|pentium|celeron|phenom|\bfx[\s-]?\d|\ba(4|6|8|10)[\s-]\d|opteron|dual[\s-]?core|quad[\s-]?core|single[\s-]?core/.test(
      text,
    )
  ) {
    return 0;
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/*  Catalogues                                                                */
/* -------------------------------------------------------------------------- */

type Gpu = {
  level: number;
  name: string;
  short: string;
  alternative?: string;
  vramGb: number;
  psuWatts: number;
  /** Relative gaming performance, RTX 3050 = 100. */
  score: number;
  search?: PriceSearch;
};

/** Keeps prebuilt PCs and laptops that name the card out of graphics card prices. */
const GPU_EXCLUDE = ["desktop", "laptop", "computer"];

const GPUS: Gpu[] = [
  {
    level: 0,
    name: "Built-in graphics (no graphics card)",
    short: "built-in graphics",
    score: 0,
    vramGb: 2,
    psuWatts: 450,
  },
  {
    level: 1,
    name: "Intel Arc A380 6GB",
    search: { query: "Intel Arc A380", include: ["arc", "a380"], exclude: GPU_EXCLUDE },
    short: "Arc A380",
    score: 60,
    alternative: "NVIDIA GeForce GTX 1650",
    vramGb: 6,
    psuWatts: 450,
  },
  {
    level: 2,
    name: "NVIDIA GeForce RTX 3050 8GB",
    search: { query: "GeForce RTX 3050 8GB", include: ["rtx", "3050", "8gb"], exclude: [...GPU_EXCLUDE, "ti", "6gb"] },
    short: "RTX 3050",
    score: 100,
    alternative: "AMD Radeon RX 6600",
    vramGb: 8,
    psuWatts: 550,
  },
  {
    level: 3,
    name: "Intel Arc B570 10GB",
    search: { query: "Intel Arc B570", include: ["arc", "b570"], exclude: GPU_EXCLUDE },
    short: "Arc B570",
    score: 150,
    alternative: "AMD Radeon RX 7600",
    vramGb: 10,
    psuWatts: 550,
  },
  {
    level: 4,
    name: "NVIDIA GeForce RTX 5060 8GB",
    search: { query: "GeForce RTX 5060 8GB", include: ["rtx", "5060", "8gb"], exclude: [...GPU_EXCLUDE, "ti"] },
    short: "RTX 5060",
    score: 195,
    alternative: "Intel Arc B580 12GB",
    vramGb: 8,
    psuWatts: 650,
  },
  {
    level: 5,
    name: "NVIDIA GeForce RTX 5060 Ti 16GB",
    search: { query: "GeForce RTX 5060 Ti 16GB", include: ["rtx", "5060", "ti", "16gb"], exclude: GPU_EXCLUDE },
    short: "RTX 5060 Ti",
    score: 230,
    alternative: "AMD Radeon RX 9060 XT 16GB",
    vramGb: 16,
    psuWatts: 650,
  },
  {
    level: 6,
    name: "NVIDIA GeForce RTX 5070 Ti 16GB",
    search: { query: "GeForce RTX 5070 Ti", include: ["rtx", "5070", "ti"], exclude: GPU_EXCLUDE },
    short: "RTX 5070 Ti",
    score: 380,
    alternative: "AMD Radeon RX 9070 XT 16GB",
    vramGb: 16,
    psuWatts: 750,
  },
  {
    level: 7,
    name: "NVIDIA GeForce RTX 5080 16GB",
    search: { query: "GeForce RTX 5080", include: ["rtx", "5080"], exclude: [...GPU_EXCLUDE, "super"] },
    short: "RTX 5080",
    score: 440,
    alternative: "AMD Radeon RX 7900 XTX 24GB",
    vramGb: 16,
    psuWatts: 850,
  },
];

type Platform = "AM4" | "AM5" | "LGA1700";

type Cpu = {
  name: string;
  short: string;
  platform: Platform;
  stockCooler: boolean;
  alternative?: string;
  /** Relative gaming performance, Core i3-12100F = 100. */
  score: number;
  /** Name of the integrated graphics, for APUs. */
  igpu?: string;
  /** Integrated graphics performance on the graphics scale (RTX 3050 = 100). */
  igpuScore?: number;
  search: PriceSearch;
};

const CPU_I3: Cpu = {
  name: "Intel Core i3-12100F",
  search: { query: "Intel Core i3 12100F", include: ["12100f"] },
  short: "Core i3-12100F",
  score: 100,
  platform: "LGA1700",
  stockCooler: true,
  alternative: "AMD Ryzen 5 5500",
};
const CPU_5600: Cpu = {
  name: "AMD Ryzen 5 5600",
  search: { query: "AMD Ryzen 5 5600", include: ["ryzen", "5600"] },
  short: "Ryzen 5 5600",
  score: 105,
  platform: "AM4",
  stockCooler: true,
  alternative: "Intel Core i5-12400F",
};
const CPU_7600: Cpu = {
  name: "AMD Ryzen 5 7600",
  search: { query: "AMD Ryzen 5 7600", include: ["ryzen", "7600"] },
  short: "Ryzen 5 7600",
  score: 135,
  platform: "AM5",
  stockCooler: true,
  alternative: "Intel Core i5-14400F",
};
const CPU_9800X3D: Cpu = {
  name: "AMD Ryzen 7 9800X3D",
  search: { query: "AMD Ryzen 7 9800X3D", include: ["9800x3d"] },
  short: "Ryzen 7 9800X3D",
  score: 185,
  platform: "AM5",
  stockCooler: false,
  alternative: "AMD Ryzen 7 7800X3D",
};
const APU_5600G: Cpu = {
  name: "AMD Ryzen 5 5600G",
  search: { query: "AMD Ryzen 5 5600G", include: ["5600g"] },
  short: "Ryzen 5 5600G",
  score: 90,
  platform: "AM4",
  stockCooler: true,
  alternative: "AMD Ryzen 5 5600GT",
  igpu: "Radeon Vega 7",
  igpuScore: 30,
};
const APU_8600G: Cpu = {
  name: "AMD Ryzen 5 8600G",
  search: { query: "AMD Ryzen 5 8600G", include: ["8600g"] },
  short: "Ryzen 5 8600G",
  score: 125,
  platform: "AM5",
  stockCooler: true,
  alternative: "AMD Ryzen 7 8700G",
  igpu: "Radeon 760M",
  igpuScore: 55,
};

/** Chipset words used in retailer searches (the B760 board must be a DDR4 one). */
const CHIPSET_QUERY: Record<Platform, string> = {
  AM4: "B550",
  AM5: "B650",
  LGA1700: "B760 DDR4",
};

/** Title words that identify each chipset; "B650M" is how boards name micro-ATX variants. */
const CHIPSET_WORDS: Record<Platform, (string | string[])[]> = {
  AM4: [["b550", "b550m"]],
  AM5: [["b650", "b650m", "b650e"]],
  LGA1700: [["b760", "b760m"], "ddr4"],
};

/** Ways retailers spell micro-ATX once titles are split into words. */
const MICRO_ATX = ["micro", "matx", "microatx", "uatx"];

const CHIPSET: Record<Platform, string> = {
  AM4: "B550",
  AM5: "B650",
  LGA1700: "B760 DDR4",
};

/* -------------------------------------------------------------------------- */
/*  Retailer searches                                                         */
/* -------------------------------------------------------------------------- */

function boardSearch(platform: Platform, large: boolean): PriceSearch {
  return {
    query: `${CHIPSET_QUERY[platform]} ${large ? "ATX" : "micro ATX"} motherboard`,
    include: [...CHIPSET_WORDS[platform], large ? "atx" : MICRO_ATX],
    exclude: large
      ? [...MICRO_ATX, "m atx", "mini", "itx", `${CHIPSET_QUERY[platform].split(" ")[0].toLowerCase()}m`]
      : ["mini", "itx"],
  };
}

function ramSearch(kitGb: number, ddr5: boolean): PriceSearch {
  return {
    query: `${kitGb}GB ${ddr5 ? "DDR5 6000" : "DDR4 3200"} desktop memory`,
    include: [`${kitGb}gb`, ddr5 ? "ddr5" : "ddr4", ddr5 ? "6000" : "3200"],
    exclude: ["sodimm", "so"],
  };
}

function ssdSearch(gb: number): PriceSearch {
  const size = gb >= 1000 ? `${gb / 1000}TB` : `${gb}GB`;
  return {
    query: `${size} NVMe internal SSD`,
    include: [size.toLowerCase(), "nvme"],
    exclude: ["external", "portable", "enclosure", "gen3", "gen3x4", "pcie 3"],
  };
}

/** Power supply sizes stores actually stock. */
const PSU_SIZES = [450, 550, 650, 750, 850, 1000];

function psuSize(watts: number): number {
  return PSU_SIZES.find((size) => size >= watts) ?? PSU_SIZES[PSU_SIZES.length - 1];
}

function psuSearch(watts: number): PriceSearch {
  const gold = watts >= 750;
  // Titles that mention any other wattage are usually a different unit.
  const otherSizes = [];
  for (let size = 300; size <= 1600; size += 50) {
    if (size !== watts) otherSizes.push(`${size}w`);
  }
  return {
    query: `${watts}W ${gold ? "80 Plus Gold" : "80 Plus Bronze"} power supply`,
    include: [`${watts}w`, gold ? "gold" : ["bronze", "gold"]],
    exclude: ["ups", "battery", "sfx", ...otherSizes],
  };
}

const COOLER_SEARCH: PriceSearch = {
  query: "Thermalright Peerless Assassin 120 SE",
  include: ["peerless", "assassin"],
};

function caseSearch(large: boolean): PriceSearch {
  return large
    ? { query: "mid tower ATX PC case", include: ["mid", "tower", ["case", "chassis"]] }
    : { query: "micro ATX PC case", include: [MICRO_ATX, ["case", "chassis", "tower"]] };
}

/**
 * Every retailer search any build can produce, most important first. The price
 * refresh script looks these up so the site never has to at request time.
 */
export function allPriceSearches(): PriceSearch[] {
  const cpus = [CPU_I3, CPU_5600, CPU_7600, CPU_9800X3D, APU_5600G, APU_8600G];
  const wattages = new Set<number>();
  for (const gpu of GPUS) {
    for (const cpu of cpus) wattages.add(psuSize(gpu.psuWatts + (cpu.stockCooler ? 0 : 100)));
  }
  const platforms: Platform[] = ["AM4", "AM5", "LGA1700"];
  return [
    ...GPUS.flatMap((gpu) => (gpu.search ? [gpu.search] : [])),
    ...cpus.map((cpu) => cpu.search),
    ...platforms.flatMap((platform) => [boardSearch(platform, false), boardSearch(platform, true)]),
    ...[16, 32].flatMap((kit) => [ramSearch(kit, false), ramSearch(kit, true)]),
    ...[500, 1000, 2000].map(ssdSearch),
    ...[...wattages].sort((a, b) => a - b).map(psuSearch),
    COOLER_SEARCH,
    caseSearch(false),
    caseSearch(true),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Tier specs                                                                */
/* -------------------------------------------------------------------------- */

type Basis = "minimum" | "recommended" | "stepped" | "headroom";

type Axis = { level: number; quote?: string };

type TierSpec = {
  basis: Basis;
  gpu: Axis;
  /** Within GPU level 0: use the stronger APU. */
  apuBoost: boolean;
  cpu: Axis;
  ramGb: number;
  ramQuote?: string;
  storageGb: number;
  storageQuote?: string;
  vramGb: number;
};

const DEFAULT_GPU_LEVEL = 1;
const DEFAULT_CPU_LEVEL = 1;
const DEFAULT_RAM_GB = 8;
const DEFAULT_STORAGE_GB = 50;

function specFromRequirements(
  req: Requirements | null,
  basis: Basis,
  fallback?: TierSpec,
): TierSpec {
  const gpuMatch = easiestOption(req?.graphics, classifyGpu);
  const vram = requiredVramGb(req?.graphics);
  let gpu: Axis;
  if (gpuMatch) {
    gpu = { level: gpuMatch.level, quote: gpuMatch.quote };
  } else if (vram !== null) {
    gpu = { level: levelFromVram(vram), quote: req?.graphics };
  } else if (req?.graphics && /directx|dx\s?\d|shader model|opengl/i.test(req.graphics)) {
    gpu = { level: 0, quote: req.graphics };
  } else if (fallback) {
    gpu = fallback.gpu;
  } else {
    gpu = { level: DEFAULT_GPU_LEVEL };
  }

  const cpuMatch = easiestOption(req?.processor, classifyCpu);
  const cpu: Axis = cpuMatch
    ? { level: cpuMatch.level, quote: cpuMatch.quote }
    : (fallback?.cpu ?? { level: DEFAULT_CPU_LEVEL });

  const ram = parseSizeGb(req?.memory);
  const storage = parseSizeGb(req?.storage);

  return {
    basis,
    gpu,
    apuBoost: false,
    cpu,
    ramGb: ram ?? fallback?.ramGb ?? DEFAULT_RAM_GB,
    ramQuote: ram !== null ? req?.memory : fallback?.ramQuote,
    storageGb: storage ?? fallback?.storageGb ?? DEFAULT_STORAGE_GB,
    storageQuote: storage !== null ? req?.storage : fallback?.storageQuote,
    vramGb: vram ?? fallback?.vramGb ?? 0,
  };
}

/** Makes sure `spec` is never weaker than `floor` on any axis. */
function atLeast(spec: TierSpec, floor: TierSpec): TierSpec {
  const gpu = spec.gpu.level >= floor.gpu.level ? spec.gpu : floor.gpu;
  const cpu = spec.cpu.level >= floor.cpu.level ? spec.cpu : floor.cpu;
  return {
    ...spec,
    gpu,
    cpu,
    apuBoost: gpu.level === 0 && (spec.apuBoost || floor.apuBoost),
    ramGb: Math.max(spec.ramGb, floor.ramGb),
    storageGb: Math.max(spec.storageGb, floor.storageGb),
    vramGb: Math.max(spec.vramGb, floor.vramGb),
  };
}

/** One step above `spec`. Built-in graphics step to a stronger APU first. */
function stepUp(spec: TierSpec, basis: Basis): TierSpec {
  let gpuLevel = spec.gpu.level;
  let apuBoost = spec.apuBoost;
  if (gpuLevel === 0 && !apuBoost && spec.cpu.level < 3) {
    apuBoost = true;
  } else {
    gpuLevel = Math.min(gpuLevel + 1, 7);
    apuBoost = false;
  }

  // Never jump to a top gaming CPU unless the game already asks for that class.
  const cpuLevel = spec.cpu.level >= 4 ? 4 : Math.min(spec.cpu.level + 1, 3);

  return {
    ...spec,
    basis,
    gpu: { level: gpuLevel, quote: spec.gpu.quote },
    apuBoost,
    cpu: { level: cpuLevel, quote: spec.cpu.quote },
    ramGb: spec.ramGb >= 12 ? Math.max(spec.ramGb, 32) : spec.ramGb,
  };
}

/* -------------------------------------------------------------------------- */
/*  Part selection                                                            */
/* -------------------------------------------------------------------------- */

function pickGpu(spec: TierSpec): { gpu: Gpu; bumped: boolean } {
  let level = spec.gpu.level;
  let bumped = false;
  while (level < 7 && GPUS[level].vramGb < spec.vramGb) {
    level += 1;
    bumped = true;
  }
  return { gpu: GPUS[level], bumped };
}

function pickCpu(spec: TierSpec, gpu: Gpu): Cpu {
  if (gpu.level === 0) {
    return spec.apuBoost || spec.cpu.level >= 3 ? APU_8600G : APU_5600G;
  }
  if (spec.cpu.level <= 1) return CPU_I3;
  if (spec.cpu.level === 2) return CPU_5600;
  if (spec.cpu.level === 3) return CPU_7600;
  return CPU_9800X3D;
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function quote(text: string | undefined): string {
  if (!text) return "";
  const clean = text.replace(/\s+/g, " ").trim().replace(/[.,;:]+$/, "");
  return clean.length > 90 ? `${clean.slice(0, 87).trimEnd()}…` : clean;
}

/** Ends a sentence that finishes on a quote without doubling up punctuation. */
function end(text: string): string {
  return /[.…!?]$/.test(text) ? text : `${text}.`;
}

function formatGb(gb: number): string {
  if (gb >= 1024) return `${+(gb / 1024).toFixed(1)} TB`;
  if (gb < 1) return `${Math.round(gb * 1024)} MB`;
  return `${+gb.toFixed(1)} GB`;
}

const BASIS_WORD: Record<Basis, string> = {
  minimum: "minimum",
  recommended: "recommended",
  stepped: "minimum",
  headroom: "recommended",
};

/** Plain-English note tying a part back to the game's listed requirement. */
function requirementNote(
  basis: Basis,
  what: string,
  text: string | undefined,
  options: { unchanged?: boolean } = {},
): string {
  const word = BASIS_WORD[basis];
  if (!text) {
    return `The developer doesn't list a ${word} ${what} spec, so this is a sensible baseline.`;
  }
  const q = quote(text);
  if (basis === "minimum" || basis === "recommended") {
    return end(`Meets the ${word} ${what}: ${q}`);
  }
  if (options.unchanged) {
    return end(`Comfortably covers the ${word} ${what}: ${q}`);
  }
  if (basis === "stepped") {
    return `One step above the minimum ${what} (${q}), since no recommended spec is listed.`;
  }
  return `A step above the recommended ${what} (${q}) for higher settings and future updates.`;
}

function buildParts(spec: TierSpec, previous?: TierSpec): Part[] {
  const { gpu, bumped } = pickGpu(spec);
  const cpu = pickCpu(spec, gpu);
  const large = gpu.level >= 4;
  const ddr5 = cpu.platform === "AM5";

  /* Graphics */
  let gpuNote: string;
  if (gpu.level === 0) {
    const integrated = `The ${cpu.short}'s built-in ${cpu.igpu} graphics`;
    gpuNote = spec.gpu.quote
      ? end(`${integrated} are enough for the ${BASIS_WORD[spec.basis]} graphics: ${quote(spec.gpu.quote)}`)
      : `${integrated} handle it, so no separate graphics card is needed.`;
  } else {
    gpuNote = requirementNote(spec.basis, "graphics", spec.gpu.quote);
  }
  if (bumped) {
    gpuNote += ` Stepped up because the game asks for ${formatGb(spec.vramGb)} of video memory.`;
  }
  const graphics: Part = {
    id: `gpu-${slug(gpu.level === 0 ? `${cpu.short} graphics` : gpu.name)}`,
    category: "Graphics",
    name: gpu.level === 0 ? `Built-in ${cpu.igpu} graphics` : gpu.name,
    note: gpuNote,
    alternative: gpu.alternative,
    ...(gpu.search ? { search: gpu.search } : { includedWith: cpu.short }),
  };

  /* Processor */
  const cpuUnchanged =
    previous !== undefined && previous.cpu.level === spec.cpu.level;
  const processor: Part = {
    id: `cpu-${slug(cpu.name)}`,
    category: "Processor",
    name: cpu.name,
    note: requirementNote(spec.basis, "processor", spec.cpu.quote, {
      unchanged: cpuUnchanged,
    }),
    alternative: cpu.alternative,
    search: cpu.search,
  };

  /* Motherboard */
  const formFactor = large ? "ATX" : "micro-ATX";
  const boardName = `${CHIPSET[cpu.platform]} ${formFactor} motherboard`;
  const motherboard: Part = {
    id: `board-${slug(boardName)}`,
    category: "Motherboard",
    name: boardName,
    note: `${cpu.platform} board that fits the ${cpu.short}${large ? ", with room for a full-size graphics card" : " in a compact build"}.`,
    search: boardSearch(cpu.platform, large),
  };

  /* Memory */
  const ramKit = spec.ramGb > 16 ? 32 : 16;
  const ramName = ddr5
    ? `${ramKit}GB (2×${ramKit / 2}GB) DDR5-6000 CL30`
    : `${ramKit}GB (2×${ramKit / 2}GB) DDR4-3200 CL16`;
  let ramNote: string;
  if (!spec.ramQuote) {
    ramNote = `The developer doesn't list a memory spec, so ${ramKit}GB is a safe baseline.`;
  } else if (spec.basis === "headroom" && ramKit === 32) {
    ramNote = `Double the recommended memory (${quote(spec.ramQuote)}) for multitasking and future updates.`;
  } else {
    ramNote = end(`Covers the ${BASIS_WORD[spec.basis]} memory: ${quote(spec.ramQuote)}`);
  }
  const memory: Part = {
    id: `ram-${slug(ramName)}`,
    category: "Memory",
    name: ramName,
    note: ramNote,
    search: ramSearch(ramKit, ddr5),
  };

  /* Storage */
  const neededGb = spec.storageGb + 150;
  const ssdGb = neededGb <= 500 ? 500 : neededGb <= 1000 ? 1000 : 2000;
  const ssdName = `${ssdGb >= 1000 ? `${ssdGb / 1000}TB` : `${ssdGb}GB`} NVMe SSD (PCIe 4.0)`;
  const storage: Part = {
    id: `ssd-${slug(ssdName)}`,
    category: "Storage",
    name: ssdName,
    note: spec.storageQuote
      ? `Fits the game's ${quote(spec.storageQuote)} with about 150 GB to spare for Windows and updates.`
      : "The developer doesn't list a storage spec, so this leaves room for Windows and a few games.",
    search: ssdSearch(ssdGb),
  };

  /* Power supply */
  const watts = psuSize(gpu.psuWatts + (cpu.stockCooler ? 0 : 100));
  const gold = watts >= 750;
  const psuName = gold
    ? `${watts}W 80+ Gold (ATX 3.1) power supply`
    : `${watts}W 80+ Bronze power supply`;
  const psu: Part = {
    id: `psu-${slug(psuName)}`,
    category: "Power supply",
    name: psuName,
    note:
      gpu.level === 0
        ? `Plenty for the ${cpu.short} on its own, with room to add a graphics card later.`
        : `Sized for the ${gpu.short} and ${cpu.short} with safe headroom.`,
    search: psuSearch(watts),
  };

  /* Cooling */
  const cooling: Part = cpu.stockCooler
    ? {
        id: `cooler-stock-${slug(cpu.short)}`,
        category: "Cooling",
        name: `Stock cooler (included with the ${cpu.short})`,
        note: `The ${cpu.short} ships with a cooler that keeps it cool at stock settings.`,
        includedWith: cpu.short,
      }
    : {
        id: "cooler-dual-tower-air",
        category: "Cooling",
        name: "Thermalright Peerless Assassin 120 SE (dual-tower air)",
        note: `The ${cpu.short} doesn't include a cooler, so a dual-tower air cooler keeps it quiet under load.`,
        alternative: "Thermalright Phantom Spirit 120",
        search: COOLER_SEARCH,
      };

  /* Case */
  const caseName = large ? "Mid-tower ATX airflow case" : "Micro-ATX mesh case";
  const pcCase: Part = {
    id: `case-${slug(caseName)}`,
    category: "Case",
    name: caseName,
    note: large
      ? `Mesh front and room for the ${gpu.short} to breathe.`
      : "Compact mesh case with enough airflow for this build.",
    search: caseSearch(large),
  };

  return [graphics, processor, motherboard, memory, storage, psu, cooling, pcCase];
}

function summarize(parts: Part[], spec: TierSpec): string {
  const [graphics, processor, , memory, storage] = parts;
  const ram = memory.name.split(" ")[0];
  const ddr = memory.name.includes("DDR5") ? "DDR5" : "DDR4";
  const ssd = storage.name.split(" ")[0];
  const gpu = pickGpu(spec).gpu;
  if (gpu.level === 0) {
    return `A ${processor.name.replace(/^AMD /, "")} using its ${graphics.name.replace(/^Built-in /, "built-in ")}, ${ram} of ${ddr} and a ${ssd} SSD. No graphics card needed.`;
  }
  return `${graphics.name.replace(/^(NVIDIA|Intel|AMD) (GeForce |Radeon )?/, "")} paired with a ${processor.name.replace(/^(AMD|Intel) /, "")}, ${ram} of ${ddr} and a ${ssd} NVMe SSD.`;
}

/** The scores the frame-rate estimate needs for the parts a spec picks. */
function hardwareScore(spec: TierSpec) {
  const { gpu } = pickGpu(spec);
  const cpu = pickCpu(spec, gpu);
  const integrated = gpu.level === 0;
  return {
    gpuName: integrated ? `built-in ${cpu.igpu}` : gpu.short,
    gpuScore: integrated ? (cpu.igpuScore ?? 25) : gpu.score,
    vramGb: integrated ? null : gpu.vramGb,
    cpuName: cpu.short,
    cpuScore: cpu.score,
  };
}

/* -------------------------------------------------------------------------- */
/*  Entry point                                                               */
/* -------------------------------------------------------------------------- */

export function recommendBuilds(
  gameName: string,
  requirements: { minimum: Requirements | null; recommended: Requirements | null },
): Build[] {
  const minimum = specFromRequirements(requirements.minimum, "minimum");

  const recommended = requirements.recommended
    ? atLeast(
        specFromRequirements(requirements.recommended, "recommended", minimum),
        minimum,
      )
    : stepUp(minimum, "stepped");

  const headroom = stepUp(recommended, "headroom");

  const minParts = buildParts(minimum);
  const recParts = buildParts(recommended, minimum);
  const headParts = buildParts(headroom, recommended);

  const demand: GameDemand = {
    gpuMinLevel: minimum.gpu.level,
    gpuRecLevel: requirements.recommended ? recommended.gpu.level : null,
    cpuRecLevel: recommended.cpu.level,
    vramGb: recommended.vramGb,
  };
  const estimate = (spec: TierSpec) => estimatePerformance(demand, hardwareScore(spec));

  return [
    {
      tier: "minimum",
      label: "Minimum",
      name: "Minimum",
      target: `Runs ${gameName} at its minimum settings for the lowest cost.`,
      summary: summarize(minParts, minimum),
      parts: minParts,
      performance: estimate(minimum),
    },
    {
      tier: "recommended",
      label: "Recommended",
      name: "Recommended",
      target: requirements.recommended
        ? `Built for ${gameName}'s recommended settings.`
        : `One step above ${gameName}'s minimum spec, since no recommended spec is listed.`,
      summary: summarize(recParts, recommended),
      parts: recParts,
      performance: estimate(recommended),
    },
    {
      tier: "headroom",
      label: "High-End",
      name: "Headroom",
      target: `Extra headroom for higher settings and future updates to ${gameName}.`,
      summary: summarize(headParts, headroom),
      parts: headParts,
      performance: estimate(headroom),
    },
  ];
}
