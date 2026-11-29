"use client";

import { Suspense, use } from "react";
import type { Build } from "@/lib/hardware";
import type { PriceMap } from "@/lib/pricing/types";
import { formatUsd } from "@/lib/format";

type Props = { build: Build; prices: Promise<PriceMap> };

export function BuildSummary({ build, prices }: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-foreground px-6 py-7 text-background md:flex-row md:items-end md:justify-between md:gap-8 md:px-8">
      <div className="flex flex-col gap-3">
        <p className="font-display text-3xl font-semibold tracking-[-0.05em] md:text-4xl">
          {build.name} build
        </p>
        <p className="text-lg font-medium text-balance text-white">{build.target}</p>
        <p className="text-sm text-white/60">{build.summary}</p>
      </div>
      <Suspense fallback={null}>
        <BuildTotal build={build} prices={prices} />
      </Suspense>
    </div>
  );
}

function BuildTotal({ build, prices }: Props) {
  const map = use(prices);
  const buyable = build.parts.filter((part) => map[part.id]?.status !== "included");
  let total = 0;
  let priced = 0;
  for (const part of buyable) {
    const price = map[part.id];
    if (price?.status === "found") {
      total += price.best.price;
      priced++;
    }
  }
  if (priced === 0) return null;

  return (
    <div className="flex shrink-0 flex-col gap-1 md:items-end md:text-right">
      <p className="text-sm text-white/60">
        {priced === buyable.length ? "Total at lowest prices" : `${priced} of ${buyable.length} parts priced`}
      </p>
      <p className="font-display text-3xl font-semibold tracking-[-0.05em] tabular-nums md:text-4xl">
        {formatUsd(total)}
      </p>
    </div>
  );
}
