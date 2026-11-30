"use client";

import { useId, useRef, useState } from "react";
import type { Build, TierId } from "@/lib/hardware";
import type { PriceMap } from "@/lib/pricing/types";
import { cn } from "@/lib/utils";
import { BuildSummary } from "@/components/build-summary";
import { PartRow } from "@/components/part-row";
import { PerformanceEstimate } from "@/components/performance-estimate";

export function BuildRecommendations({
  builds,
  prices,
}: {
  builds: Build[];
  /** Streams in after the page renders; each price slot suspends on it. */
  prices: Promise<PriceMap>;
}) {
  const id = useId();
  const [selected, setSelected] = useState<TierId>("recommended");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const build = builds.find((b) => b.tier === selected) ?? builds[0];

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % builds.length;
    if (event.key === "ArrowLeft") next = (index - 1 + builds.length) % builds.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = builds.length - 1;
    if (next === null) return;
    event.preventDefault();
    setSelected(builds[next].tier);
    tabRefs.current[next]?.focus();
  }

  return (
    <section aria-labelledby={`${id}-heading`} className="flex flex-col gap-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <h2
            id={`${id}-heading`}
            className="text-2xl font-semibold tracking-tight text-balance md:text-3xl"
          >
            Recommended components
          </h2>
          <p className="text-muted-foreground">Pick a build tier to see the parts we suggest.</p>
        </div>
        <div
          role="tablist"
          aria-label="Build tier"
          className="flex self-start rounded-full border p-1 md:self-auto"
        >
          {builds.map((b, index) => {
            const isActive = b.tier === selected;
            return (
              <button
                key={b.tier}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${b.tier}`}
                aria-selected={isActive}
                aria-controls={`${id}-panel`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setSelected(b.tier)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${build.tier}`}
        className="flex flex-col gap-6"
      >
        <BuildSummary build={build} prices={prices} />
        <PerformanceEstimate estimate={build.performance} />
        <ul className="divide-y rounded-2xl border">
          {build.parts.map((part) => (
            <PartRow key={part.category} part={part} prices={prices} />
          ))}
        </ul>
      </div>
    </section>
  );
}
