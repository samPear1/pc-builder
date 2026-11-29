import Image from "next/image";
import type { GameDetails } from "@/lib/steam";

export function GameIntro({ game }: { game: GameDetails }) {
  const meta = [game.developers.join(", "), game.releaseDate].filter(Boolean).join(" · ");
  return (
    <section aria-labelledby="game-title" className="flex flex-col gap-8 md:flex-row md:items-center">
      {game.headerImage && (
        <Image
          src={game.headerImage}
          alt={`${game.name} header artwork`}
          width={460}
          height={215}
          loading="eager"
          fetchPriority="high"
          className="aspect-[460/215] w-full shrink-0 rounded-2xl border object-cover md:w-[420px]"
        />
      )}
      <div className="flex min-w-0 flex-col gap-4">
        {game.genres.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Genres">
            {game.genres.slice(0, 3).map((genre) => (
              <li key={genre} className="rounded-full border px-3 py-1 text-xs font-medium">
                {genre}
              </li>
            ))}
          </ul>
        )}
        <h1 id="game-title" className="text-3xl font-semibold tracking-tight text-balance md:text-5xl">
          {game.name}
        </h1>
        {game.shortDescription && (
          <p className="text-muted-foreground">{game.shortDescription}</p>
        )}
        {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
      </div>
    </section>
  );
}
