"use client";

import { Suspense, use } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Part } from "@/lib/hardware";
import type { PriceMap } from "@/lib/pricing/types";
import { formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

type SlotProps = { part: Part; prices: Promise<PriceMap> };

export function PriceSlot({ part, prices }: SlotProps) {
  return (
    <Suspense fallback={<PriceSkeleton />}>
      <PriceValue part={part} prices={prices} />
    </Suspense>
  );
}

function Shell({ children, solid }: { children: React.ReactNode; solid?: boolean }) {
  return (
    <div
      className={cn(
        "flex min-h-24 flex-col justify-center gap-1 rounded-xl px-5 py-4",
        solid
          ? "bg-white text-neutral-950"
          : "border border-dashed border-foreground/25 bg-white/10",
      )}
    >
      {children}
    </div>
  );
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <Shell>
      <p className="text-sm font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{body}</p>
    </Shell>
  );
}

function PriceValue({ part, prices }: SlotProps) {
  const price = use(prices)[part.id] ?? { status: "missing" };

  switch (price.status) {
    case "included":
      return <Message title="Included" body={`Comes with the ${price.includedWith}.`} />;
    case "missing":
      return <Message title="No listing found" body="Not stocked at the stores we check right now." />;
    case "unconfigured":
      return <Message title="Lowest price" body="Price comparison coming soon" />;
    case "found": {
      const { best, others } = price;
      return (
        <Shell solid>
          <p className="text-sm font-medium text-neutral-600">Lowest price</p>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {formatUsd(best.price)}
          </p>
          <a
            href={best.url}
            target="_blank"
            rel="noopener noreferrer"
            title={best.title}
            className="inline-flex items-center gap-1 self-start rounded text-sm font-medium underline decoration-neutral-950/30 underline-offset-4 hover:decoration-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
          >
            at {best.retailerName}
            <ArrowUpRight aria-hidden className="size-3.5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          {others.length > 0 && (
            <p className="text-xs text-neutral-600">
              Also{" "}
              {others
                .map((offer) => `${formatUsd(offer.price)} at ${offer.retailerName}`)
                .join(", ")}
            </p>
          )}
          <p className="text-xs text-neutral-600">Checked {best.checkedOn}</p>
        </Shell>
      );
    }
  }
}

function PriceSkeleton() {
  return (
    <Shell>
      <span className="sr-only">Checking prices…</span>
      <span aria-hidden className="h-3.5 w-24 animate-pulse rounded bg-foreground/15" />
      <span aria-hidden className="mt-1.5 h-6 w-20 animate-pulse rounded bg-foreground/15" />
    </Shell>
  );
}
