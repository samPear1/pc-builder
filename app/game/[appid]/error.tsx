"use client";

import { HomeLink } from "@/components/home-link";
import { SiteFooter } from "@/components/site-footer";
import { WordmarkHero } from "@/components/wordmark-hero";

export default function GameError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <main className="flex flex-1 flex-col">
        <WordmarkHero
          aria-labelledby="error-title"
          className="min-h-svh py-24"
          top={<HomeLink />}
        >
          <h1
            id="error-title"
            className="text-4xl font-semibold tracking-tight text-balance md:text-6xl"
          >
            Steam isn&apos;t responding
          </h1>
          <p className="mt-6 max-w-xl text-lg text-balance text-muted-foreground">
            We couldn&apos;t load this game&apos;s details right now. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-10 h-14 rounded-full bg-primary px-8 text-base font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Try again
          </button>
        </WordmarkHero>
      </main>
      <SiteFooter />
    </>
  );
}
