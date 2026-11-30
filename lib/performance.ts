/**
 * Rough frame-rate estimates for a build in a given game.
 *
 * Every graphics card and processor gets a relative performance score
 * (RTX 3050 = 100 for graphics, Core i3-12100F = 100 for processors). The
 * game's own Steam requirements calibrate how demanding it is: we assume the
 * minimum-spec hardware manages about 40 fps at 1080p Low and the
 * recommended-spec hardware about 60 fps at 1080p High, which is what most
 * developers target. Everything else scales from there.
 *
 * These are estimates, not benchmarks: no upscaling, no ray tracing.
 */

export type Preset = "low" | "medium" | "high" | "ultra";
export type ResolutionId = "1080p" | "1440p" | "4k";
export type Playability = "high-refresh" | "smooth" | "playable" | "struggles";

export const PRESETS: { id: Preset; label: string }[] = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "ultra", label: "Ultra" },
];

export type ResolutionEstimate = {
  id: ResolutionId;
  label: string;
  pixels: string;
  fps: Record<Preset, number>;
  verdict: Playability;
  /** Highest preset that reaches the verdict's frame rate; null when it struggles. */
  bestPreset: Preset | null;
  /** True when the card runs short of video memory at the higher presets. */
  vramLimited: boolean;
};

export type PerformanceEstimate = {
  resolutions: ResolutionEstimate[];
  /** Frame rate the processor can feed, regardless of resolution. */
  cpuCapFps: number;
  /** Which part sets the pace at 1080p High. */
  limitedBy: "gpu" | "cpu";
  note: string;
};

/** How demanding a game is, worked out from its listed requirements. */
export type GameDemand = {
  gpuMinLevel: number;
  /** Null when the game lists no recommended spec. */
  gpuRecLevel: number | null;
  cpuRecLevel: number;
  /** Video memory the recommended spec asks for, if stated. */
  vramGb: number;
};

export type HardwareScore = {
  gpuName: string;
  gpuScore: number;
  /** Null for integrated graphics, which borrow system memory. */
  vramGb: number | null;
  cpuName: string;
  cpuScore: number;
};

/* Typical score of the hardware a game lists at each requirement level
   (see GPU_TABLE / classifyCpu in hardware.ts). */
const GPU_LEVEL_SCORE = [20, 50, 85, 130, 185, 220, 300, 420];
const CPU_LEVEL_SCORE = [45, 60, 75, 100, 140];
/** Video memory a game typically wants at each graphics level, when it doesn't say. */
const GPU_LEVEL_VRAM = [1, 2, 3, 4, 6, 6, 8, 10];

const MIN_SPEC_FPS = 40; // 1080p Low on minimum-spec hardware
const REC_SPEC_FPS = 60; // 1080p High on recommended-spec hardware
const CPU_REC_FPS = 90; // what a recommended-spec processor can typically feed
/** Low runs this many times faster than High when no recommended spec pins it down. */
const DEFAULT_LOW_TO_HIGH = 1.7;

const RESOLUTIONS: { id: ResolutionId; label: string; pixels: string; scale: number; vram: number }[] = [
  { id: "1080p", label: "1080p", pixels: "1920 × 1080", scale: 1, vram: 1 },
  { id: "1440p", label: "1440p", pixels: "2560 × 1440", scale: 0.68, vram: 1.1 },
  { id: "4k", label: "4K", pixels: "3840 × 2160", scale: 0.38, vram: 1.3 },
];

const PRESET_VRAM: Record<Preset, number> = { low: 0.6, medium: 0.8, high: 1, ultra: 1.15 };
const VRAM_PENALTY = 0.7;
const MAX_FPS = 300;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Frames per second for each preset at 1080p, per point of graphics score. */
function presetRates(demand: GameDemand): Record<Preset, number> {
  const low = MIN_SPEC_FPS / GPU_LEVEL_SCORE[demand.gpuMinLevel];
  let high: number;
  if (demand.gpuRecLevel === null) {
    high = low / DEFAULT_LOW_TO_HIGH;
  } else {
    high = REC_SPEC_FPS / GPU_LEVEL_SCORE[demand.gpuRecLevel];
  }
  // Recommended specs anchor High; keep Low within a believable distance of it.
  const ratio = clamp(low / high, 1.4, 2.5);
  const lowRate = high * ratio;
  return {
    low: lowRate,
    medium: Math.sqrt(lowRate * high),
    high,
    ultra: high / 1.3,
  };
}

function roundFps(fps: number): number {
  if (fps >= MAX_FPS) return MAX_FPS;
  if (fps < 10) return Math.max(1, Math.round(fps));
  return Math.round(fps / 5) * 5;
}

function verdictFor(fps: Record<Preset, number>): { verdict: Playability; bestPreset: Preset | null } {
  const highestAt = (threshold: number) =>
    [...PRESETS].reverse().find((preset) => fps[preset.id] >= threshold)?.id ?? null;

  const smooth = highestAt(60);
  if (smooth) return { verdict: fps[smooth] >= 120 ? "high-refresh" : "smooth", bestPreset: smooth };
  const playable = highestAt(30);
  if (playable) return { verdict: "playable", bestPreset: playable };
  return { verdict: "struggles", bestPreset: null };
}

export function estimatePerformance(demand: GameDemand, hw: HardwareScore): PerformanceEstimate {
  const rates = presetRates(demand);
  const cpuCapFps = (CPU_REC_FPS * hw.cpuScore) / CPU_LEVEL_SCORE[demand.cpuRecLevel];
  const gameVram = demand.vramGb > 0 ? demand.vramGb : GPU_LEVEL_VRAM[demand.gpuRecLevel ?? demand.gpuMinLevel];

  const resolutions = RESOLUTIONS.map((res): ResolutionEstimate => {
    let vramLimited = false;
    const fps = {} as Record<Preset, number>;
    for (const { id } of PRESETS) {
      let gpuFps = hw.gpuScore * rates[id] * res.scale;
      const needed = gameVram * res.vram * PRESET_VRAM[id];
      if (hw.vramGb !== null && needed > hw.vramGb) {
        gpuFps *= VRAM_PENALTY;
        vramLimited = true;
      }
      fps[id] = roundFps(Math.min(gpuFps, cpuCapFps));
    }
    return { id: res.id, label: res.label, pixels: res.pixels, fps, ...verdictFor(fps), vramLimited };
  });

  const gpuAt1080High = hw.gpuScore * rates.high;
  const limitedBy = gpuAt1080High > cpuCapFps ? "cpu" : "gpu";
  const cap = roundFps(cpuCapFps);
  const capText = cap >= MAX_FPS ? `${MAX_FPS}+ fps` : `about ${cap} fps`;
  const note =
    limitedBy === "cpu"
      ? `At 1080p the ${hw.cpuName} sets the pace, topping out near ${capText}, so higher presets cost little.`
      : `The ${hw.gpuName} is the limiting part here; the ${hw.cpuName} could feed it up to ${capText}.`;

  return { resolutions, cpuCapFps: cap, limitedBy, note };
}
