import Link from "next/link";
import { GameSearch } from "@/components/game-search";
import { HowItWorks } from "@/components/how-it-works";
import { SiteFooter } from "@/components/site-footer";
import { WordmarkHero } from "@/components/wordmark-hero";

const EXAMPLES = [
  { name: "Cyberpunk 2077", appId: 1091500 },
  { name: "Baldur's Gate 3", appId: 1086940 },
  { name: "Counter-Strike 2", appId: 730 },
];

export default function Home() {
  return (
    <>
      <main className="flex flex-1 flex-col">
        <WordmarkHero aria-labelledby="hero-title" className="min-h-svh py-24">
          <h1
            id="hero-title"
            className="text-4xl font-semibold tracking-tight text-balance md:text-6xl"
          >
            Build the right PC for the games you play.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-balance text-muted-foreground">
            Search a game and get component recommendations matched to what it actually needs.
          </p>
          <GameSearch size="lg" className="mt-10 text-left" />
          <p className="mt-5 text-sm text-muted-foreground">
            Try{" "}
            {EXAMPLES.map((game, index) => (
              <span key={game.appId}>
                <Link
                  href={`/game/${game.appId}`}
                  className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
                >
                  {game.name}
                </Link>
                {index === 0 ? ", " : index === 1 ? ", or " : ""}
              </span>
            ))}
          </p>
          <p className="mt-3 max-w-2xl text-xs text-balance text-muted-foreground">
            Only games sold on Steam are supported. Epic Games Store titles like Fortnite won&apos;t
            show up in search.
          </p>
        </WordmarkHero>
        <HowItWorks />
      </main>
      <SiteFooter />
    </>
  );
}
