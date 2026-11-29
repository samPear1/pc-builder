import { Cpu, Gauge, Tag, type LucideIcon } from "lucide-react";

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Gauge,
    title: "Search your game",
    body: "Find any title on Steam and we pull its official system requirements.",
  },
  {
    icon: Cpu,
    title: "Get matched parts",
    body: "See Minimum, Recommended, and High-End builds tuned to that game.",
  },
  {
    icon: Tag,
    title: "Compare prices",
    body: "Lowest prices from Best Buy and Amazon, side by side with every part.",
  },
];

/** The three steps, shown inside the home search dropdown before anything is typed. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="p-4 text-left sm:p-6">
      <h2
        id="how-it-works"
        className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
      >
        How it works
      </h2>
      {/* One line per step on phones; number, title and body stacked from sm up. */}
      <ol className="mt-3 grid gap-2.5 sm:mt-4 sm:grid-cols-3 sm:gap-6">
        {STEPS.map(({ icon: Icon, title, body }, index) => (
          <li
            key={title}
            className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 border-t border-current pt-2.5 sm:grid-cols-[1fr_auto] sm:gap-y-1.5 sm:pt-3"
          >
            <span className="font-mono text-xs">{String(index + 1).padStart(2, "0")}</span>
            <h3 className="text-sm font-semibold tracking-tight sm:col-span-2 sm:row-start-2">
              {title}
            </h3>
            <Icon aria-hidden className="size-4 sm:col-start-2 sm:row-start-1" />
            <p className="hidden text-sm text-muted-foreground sm:col-span-2 sm:block">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
