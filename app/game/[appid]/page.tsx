import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuildRecommendations } from "@/components/build-recommendations";
import { GameIntro } from "@/components/game-intro";
import { GamePageSkeleton } from "@/components/game-page-skeleton";
import { RequirementsPanel } from "@/components/requirements-panel";
import { GameSearch } from "@/components/game-search";
import { HomeLink } from "@/components/home-link";
import { SiteFooter } from "@/components/site-footer";
import { WordmarkHero } from "@/components/wordmark-hero";
import { recommendBuilds } from "@/lib/hardware";
import { getPartPrices } from "@/lib/pricing";
import { getGameDetails } from "@/lib/steam";

function parseAppId(value: string): number | null {
  if (!/^\d{1,10}$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/game/[appid]">): Promise<Metadata> {
  const { appid } = await params;
  const appId = parseAppId(appid);
  const game = appId ? await getGameDetails(appId) : null;
  if (!game) return { title: "Game not found · ForgeRig" };
  return {
    title: `Best PC build for ${game.name} · ForgeRig`,
    description: `PC component recommendations for ${game.name}, matched to its official Steam system requirements.`,
  };
}

async function GameContent({ params }: Pick<PageProps<"/game/[appid]">, "params">) {
  const { appid } = await params;
  const appId = parseAppId(appid);
  if (!appId) notFound();

  const game = await getGameDetails(appId);
  if (!game) notFound();

  const builds = recommendBuilds(game.name, game.requirements);
  // Not awaited: the builds render now and prices stream in behind them.
  const prices = getPartPrices(builds.flatMap((build) => build.parts));

  return (
    <div className="flex flex-col gap-20">
      <GameIntro game={game} />
      <BuildRecommendations builds={builds} prices={prices} />
      <RequirementsPanel
        minimum={game.requirements.minimum}
        recommended={game.requirements.recommended}
      />
    </div>
  );
}

export default function GamePage({ params }: PageProps<"/game/[appid]">) {
  return (
    <>
      <WordmarkHero
        role="search"
        aria-label="Search for another game"
        className="min-h-[260px] py-24 md:min-h-[440px]"
        top={<HomeLink />}
      >
        <GameSearch size="lg" className="text-left" />
      </WordmarkHero>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pt-4 pb-16 md:pb-24">
        <Suspense fallback={<GamePageSkeleton />}>
          <GameContent params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
