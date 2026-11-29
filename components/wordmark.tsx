import { cn } from "@/lib/utils";

const LETTERS = "FORGERIG".split("");

/** Oversized decorative "FORGERIG" that bleeds slightly off both sides of the screen. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 flex select-none justify-center overflow-hidden",
        className,
      )}
    >
      {/* pr-[0.2em] offsets the advance the negative tracking removes after the
          last letter, so the ink is centred and bleeds evenly on both sides. */}
      <span className="font-display pr-[0.2em] text-[25vw] leading-[0.85] font-bold tracking-[-0.1em] whitespace-nowrap text-wordmark">
        {LETTERS.map((letter, index) => (
          <span
            key={index}
            className="wordmark-letter"
            style={{ animationDelay: `${index * 70}ms` }}
          >
            {letter}
          </span>
        ))}
      </span>
    </div>
  );
}
