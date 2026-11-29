"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Photos grouped by kind, so they can be dealt out evenly across columns. */
const BUCKETS: string[][] = [
  ["gpu", "gpu-2", "gpu-3", "extra-54"],
  ["cpu", "extra-7", "cpu-2", "extra-26", "cpu-3", "extra-28", "extra-30", "extra-31", "extra-12"],
  ["extra-10", "extra-35", "extra-38", "extra-36", "extra-40", "extra-39", "extra-41", "extra-42", "extra-43", "extra-46", "extra-52"],
  ["motherboard", "extra-13", "motherboard-2", "extra-8", "motherboard-3", "extra-14", "extra-2", "extra-9", "extra-15", "extra-18", "extra-25", "extra-32", "extra-33"],
  ["cooler", "extra-56", "cooler-2", "extra-59", "cooler-3", "extra-57", "extra-61", "extra-62"],
  ["ram", "ram-2", "ssd", "ram-3"],
  ["extra-47", "extra-48", "extra-50"],
];

/** Round-robin through the buckets so consecutive photos are different kinds. */
const PHOTOS: string[] = [];
for (let round = 0; PHOTOS.length < BUCKETS.flat().length; round++) {
  for (const bucket of BUCKETS) if (bucket[round]) PHOTOS.push(`/parts/${bucket[round]}.webp`);
}

const PER_COLUMN = 7;

type Column = {
  visible: string;
  /** Seconds for one full loop of the column when left alone. */
  seconds: number;
  /** Where in its loop the column starts, 0 to 1, so rows never line up. */
  start: number;
};

/** Seven columns on desktop, five on tablets, three on phones. */
const COLUMNS: Column[] = [
  { visible: "flex", seconds: 70, start: 0.1 },
  { visible: "flex", seconds: 54, start: 0.55 },
  { visible: "flex", seconds: 64, start: 0.3 },
  { visible: "hidden md:flex", seconds: 50, start: 0.8 },
  { visible: "hidden md:flex", seconds: 60, start: 0.45 },
  { visible: "hidden lg:flex", seconds: 66, start: 0.15 },
  { visible: "hidden lg:flex", seconds: 56, start: 0.65 },
];

/**
 * Every column gets its own photos (column 0 takes photos 0, 7, 14, …), so no
 * photo appears in two places. A column only shows its own photos again after
 * scrolling past all seven, by which point the first ones are off screen.
 */
function photosFor(column: number): string[] {
  return Array.from({ length: PER_COLUMN }, (_, k) => PHOTOS[column + k * COLUMNS.length]);
}

/** Alternate columns travel up and down. */
const direction = (index: number) => (index % 2 === 0 ? 1 : -1);

/**
 * Gallery behind the home wordmark. Columns drift on their own, alternating
 * up and down. Each track holds its photos
 * twice, so wrapping the offset at half its height loops seamlessly.
 */
export function PartMosaic() {
  const tracks = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const startedAt = performance.now();

    function tick(now: number) {
      const elapsed = (now - startedAt) / 1000;
      tracks.current.forEach((track, index) => {
        if (!track || track.offsetParent === null) return;
        const column = COLUMNS[index];
        const half = track.offsetHeight / 2;
        if (half === 0) return;
        const travelled = (elapsed / column.seconds) * half;
        const raw = column.start * half + direction(index) * travelled;
        const offset = ((raw % half) + half) % half;
        track.style.transform = `translate3d(0, ${-offset}px, 0)`;
      });
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-y-0 inset-x-3 flex gap-3 md:inset-x-6 md:gap-5 lg:inset-x-12 lg:gap-7">
        {COLUMNS.map((column, index) => {
          const photos = photosFor(index);
          return (
            <div key={index} className={cn("min-w-0 flex-1 flex-col", column.visible)}>
              <div
                ref={(el) => {
                  tracks.current[index] = el;
                }}
                className="will-change-transform"
                // Matches the script's first frame, so there's no jump on load.
                style={{ transform: `translate3d(0, ${-column.start * 50}%, 0)` }}
              >
                {[...photos, ...photos].map((src, k) => (
                  <div key={k} className="pb-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- decorative, pre-sized */}
                    <img
                      src={src}
                      alt=""
                      width={480}
                      height={640}
                      loading="eager"
                      decoding="async"
                      className="aspect-[3/4] w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {/* One flat black wash keeps the photos in the background. */}
      <div className="absolute inset-0 bg-background/65" />
    </div>
  );
}
