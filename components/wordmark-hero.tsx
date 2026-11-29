import { cn } from "@/lib/utils";
import { Wordmark } from "@/components/wordmark";

type WordmarkHeroProps = {
  children: React.ReactNode;
  className?: string;
  /** Extra content pinned above the centred column, e.g. the home link. */
  top?: React.ReactNode;
} & Pick<React.HTMLAttributes<HTMLElement>, "aria-labelledby" | "aria-label" | "role">;

/** Orange hero with the oversized FORGERIG wordmark behind centred content. */
export function WordmarkHero({ children, className, top, ...rest }: WordmarkHeroProps) {
  return (
    <section
      {...rest}
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden",
        className,
      )}
    >
      <Wordmark className="top-1/2 -translate-y-1/2" />
      {top && (
        <div className="absolute inset-x-0 top-0 z-20">
          <div className="mx-auto w-full max-w-6xl px-6 pt-6">{top}</div>
        </div>
      )}
      <div className="hero-reveal relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center px-6 text-center">
        {children}
      </div>
    </section>
  );
}
