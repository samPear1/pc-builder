import Link from "next/link";
import { GameSearch } from "@/components/game-search";
import { HowItWorks } from "@/components/how-it-works";
import { PartMosaic } from "@/components/part-mosaic";
import { SiteFooter } from "@/components/site-footer";
import { WordmarkHero } from "@/components/wordmark-hero";

const EXAMPLES = [
  { name: "Cyberpunk 2077", appId: 1091500 },
  { name: "Baldur's Gate 3", appId: 1086940 },
  { name: "Counter-Strike 2", appId: 730 },
];

export default function Home() {
  return (
    // Exactly one screen tall, so the home page never scrolls.
    <div className="flex h-svh flex-col overflow-hidden">
      <main className="flex min-h-0 flex-1 flex-col">
        <WordmarkHero
          aria-labelledby="hero-title"
          className="min-h-0 flex-1 py-10"
          backdrop={<PartMosaic />}
        >
          <h1
            id="hero-title"
            className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl md:text-6xl"
          >
            Build the right PC for the games you play.
          </h1>
          <p className="mt-4 max-w-xl text-base font-medium text-balance md:mt-6 md:text-lg">
            Search a game and get component recommendations matched to what it actually needs.
          </p>
          <GameSearch size="lg" className="mt-6 text-left md:mt-10" intro={<HowItWorks />} />
          <p className="mt-5 text-sm font-medium">
            Try{" "}
            {EXAMPLES.map((game, index) => (
              <span key={game.appId}>
                <Link
                  href={`/game/${game.appId}`}
                  className="rounded-sm font-semibold underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {game.name}
                </Link>
                {index === 0 ? ", " : index === 1 ? ", or " : ""}
              </span>
            ))}
          </p>
          <p className="mt-3 max-w-2xl text-xs font-medium text-balance">
            Only games sold on Steam are supported. Epic Games Store titles like Fortnite won&apos;t
            show up in search.
          </p>
        </WordmarkHero>
      </main>
      <SiteFooter />
    </div>
  );
}
