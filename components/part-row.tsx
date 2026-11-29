import {
  Box,
  Cpu,
  Fan,
  HardDrive,
  MemoryStick,
  Microchip,
  MonitorPlay,
  Plug,
  type LucideIcon,
} from "lucide-react";
import type { Part, PartCategory } from "@/lib/hardware";
import type { PriceMap } from "@/lib/pricing/types";
import { PriceSlot } from "@/components/price-slot";

const ICONS: Record<PartCategory, LucideIcon> = {
  Graphics: MonitorPlay,
  Processor: Cpu,
  Motherboard: Microchip,
  Memory: MemoryStick,
  Storage: HardDrive,
  "Power supply": Plug,
  Cooling: Fan,
  Case: Box,
};

export function PartRow({ part, prices }: { part: Part; prices: Promise<PriceMap> }) {
  const Icon = ICONS[part.category];
  return (
    <li className="grid gap-6 p-6 md:grid-cols-[1fr_280px] md:items-center">
      <div className="flex min-w-0 gap-4">
        <span
          title={part.category}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-foreground/20"
        >
          <Icon aria-hidden className="size-4.5" />
          <span className="sr-only">{part.category}</span>
        </span>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 className="text-lg font-semibold tracking-tight text-balance">{part.name}</h3>
          <p className="text-sm text-muted-foreground">{part.note}</p>
          {part.alternative && (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Alternative:</span> {part.alternative}
            </p>
          )}
        </div>
      </div>
      <PriceSlot part={part} prices={prices} />
    </li>
  );
}
