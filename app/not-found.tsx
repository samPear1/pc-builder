import { GameSearch } from "@/components/game-search";
import { HomeLink } from "@/components/home-link";
import { SiteFooter } from "@/components/site-footer";
import { WordmarkHero } from "@/components/wordmark-hero";

export default function NotFound() {
  return (
    <>
      <main className="flex flex-1 flex-col">
        <WordmarkHero
          aria-labelledby="not-found-title"
          className="min-h-svh py-24"
          top={<HomeLink />}
        >
          <h1
            id="not-found-title"
            className="text-4xl font-semibold tracking-tight text-balance md:text-6xl"
          >
            We couldn&apos;t find that game
          </h1>
          <p className="mt-6 max-w-xl text-lg text-balance text-muted-foreground">
            It may not be available on the Steam store. Try another search.
          </p>
          <GameSearch size="lg" className="mt-10 text-left" />
        </WordmarkHero>
      </main>
      <SiteFooter />
    </>
  );
}
