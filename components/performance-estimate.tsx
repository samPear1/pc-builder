import { Gauge } from "lucide-react";
import {
  PRESETS,
  type PerformanceEstimate as Estimate,
  type Playability,
  type ResolutionEstimate,
} from "@/lib/performance";
import { cn } from "@/lib/utils";

const VERDICT: Record<Playability, { label: string; className: string }> = {
  "high-refresh": { label: "High refresh", className: "bg-primary text-primary-foreground" },
  smooth: { label: "Smooth", className: "bg-primary text-primary-foreground" },
  playable: { label: "Playable", className: "border border-foreground/40" },
  struggles: { label: "Not recommended", className: "border border-dashed text-muted-foreground" },
};

/** Bars fill up at this frame rate. */
const BAR_FULL_FPS = 144;

function formatFps(fps: number): string {
  return fps >= 300 ? "300+" : `${fps}`;
}

function verdictDetail(res: ResolutionEstimate): string {
  const preset = PRESETS.find((p) => p.id === res.bestPreset)?.label;
  switch (res.verdict) {
    case "high-refresh":
      return `120+ fps at ${preset} settings`;
    case "smooth":
      return `60+ fps at ${preset} settings`;
    case "playable":
      return `30–60 fps at ${preset} settings`;
    case "struggles":
      return "Under 30 fps even at Low";
  }
}

function ResolutionCard({ res }: { res: ResolutionEstimate }) {
  const verdict = VERDICT[res.verdict];
  return (
    <div className="flex flex-col gap-5 rounded-xl border p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <h4 className="font-display text-2xl font-semibold tracking-[-0.04em]">{res.label}</h4>
          <p className="text-xs text-muted-foreground tabular-nums">{res.pixels}</p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap",
            verdict.className,
          )}
        >
          {verdict.label}
        </span>
      </div>
      <p className="-mt-2 text-sm text-muted-foreground">{verdictDetail(res)}</p>

      <table className="w-full text-sm">
        <caption className="sr-only">
          Estimated frames per second at {res.label} for each graphics preset
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Preset</th>
            <th scope="col">Estimated fps</th>
          </tr>
        </thead>
        <tbody>
          {PRESETS.map((preset) => {
            const fps = res.fps[preset.id];
            return (
              <tr key={preset.id}>
                <th scope="row" className="w-16 py-1.5 pr-3 text-left font-normal text-muted-foreground">
                  {preset.label}
                </th>
                <td className="py-1.5" aria-hidden>
                  <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        fps >= 60 ? "bg-primary" : fps >= 30 ? "bg-foreground/60" : "bg-foreground/25",
                      )}
                      style={{ width: `${Math.min(fps / BAR_FULL_FPS, 1) * 100}%` }}
                    />
                  </div>
                </td>
                <td className="w-16 py-1.5 pl-3 text-right font-medium tabular-nums">
                  {formatFps(fps)}
                  <span className="ml-0.5 text-xs font-normal text-muted-foreground">fps</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {res.vramLimited && (
        <p className="text-xs text-muted-foreground">
          Video memory runs short at the higher presets here.
        </p>
      )}
    </div>
  );
}

export function PerformanceEstimate({ estimate }: { estimate: Estimate }) {
  return (
    <section aria-label="Estimated performance" className="flex flex-col gap-5 rounded-2xl border p-6">
      <div className="flex gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-foreground/20">
          <Gauge aria-hidden className="size-4.5" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-lg font-semibold tracking-tight">Estimated performance</h3>
          <p className="text-sm text-muted-foreground">{estimate.note}</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {estimate.resolutions.map((res) => (
          <ResolutionCard key={res.id} res={res} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Estimates based on this build&apos;s graphics card and processor against the game&apos;s
        listed requirements, at native resolution without ray tracing. Upscaling such as DLSS or
        FSR can add 30–60%. Real results vary by scene and driver.
      </p>
    </section>
  );
}
