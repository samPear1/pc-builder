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
    body: "Lowest prices from major retailers, side by side with every part.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="border-t">
      <div className="mx-auto w-full max-w-6xl px-6 py-20">
        <h2
          id="how-it-works"
          className="text-2xl font-semibold tracking-tight text-balance md:text-3xl"
        >
          How it works
        </h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <li key={title} className="flex flex-col gap-4 border-t border-foreground pt-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm">{String(index + 1).padStart(2, "0")}</span>
                <Icon aria-hidden className="size-5" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-balance">{title}</h3>
              <p className="text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
