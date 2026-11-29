"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import useSWR from "swr";
import { Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SteamSearchResult } from "@/lib/steam";

type SearchResponse = { results: SteamSearchResult[] };

async function fetcher(url: string): Promise<SearchResponse> {
  const res = await fetch(url);
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.error ?? "Steam search is unavailable right now.");
  }
  return json as SearchResponse;
}

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

type GameSearchProps = {
  size?: "sm" | "lg";
  className?: string;
  autoFocus?: boolean;
  /** Shown in the dropdown when the search is focused but nothing is typed yet. */
  intro?: React.ReactNode;
};

export function GameSearch({ size = "lg", className, autoFocus, intro }: GameSearchProps) {
  const router = useRouter();
  const id = useId();
  const inputId = `${id}-input`;
  const listId = `${id}-list`;
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const term = useDebouncedValue(query.trim(), 250);
  const key = term.length >= 2 ? `/api/search?q=${encodeURIComponent(term)}` : null;

  const { data, error, isValidating } = useSWR<SearchResponse, Error>(key, fetcher, {
    keepPreviousData: true,
    revalidateOnFocus: false,
  });

  const hasQuery = query.trim().length >= 2;
  const results = hasQuery && key && !error ? (data?.results ?? []) : [];
  const loading = hasQuery && Boolean(key) && isValidating;
  const settled = hasQuery && Boolean(key) && !isValidating && (data || error);
  const showEmpty = settled && results.length === 0;
  const expanded = open && (results.length > 0 || Boolean(showEmpty));
  const showIntro = open && Boolean(intro) && !hasQuery;
  const active = activeIndex < results.length ? activeIndex : -1;

  // Close the list when clicking anywhere outside the search.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function choose(game: SteamSearchResult) {
    setOpen(false);
    setActiveIndex(-1);
    setQuery("");
    router.push(`/game/${game.id}`);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowDown": {
        if (results.length === 0) return;
        event.preventDefault();
        setOpen(true);
        setActiveIndex((i) => (i + 1 >= results.length ? 0 : i + 1));
        break;
      }
      case "ArrowUp": {
        if (results.length === 0) return;
        event.preventDefault();
        setOpen(true);
        setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
        break;
      }
      case "Enter": {
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        const game = results[active] ?? results[0];
        if (game) {
          event.preventDefault();
          choose(game);
        }
        break;
      }
      case "Escape": {
        if (open) {
          event.preventDefault();
          setOpen(false);
          setActiveIndex(-1);
        }
        break;
      }
    }
  }

  const lg = size === "lg";

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <label htmlFor={inputId} className="sr-only">
        Search for a Steam game
      </label>
      <div
        className={cn(
          "light-surface flex items-center gap-3 rounded-full border border-foreground/10 bg-white text-foreground transition-[border-color,box-shadow]",
          "focus-within:border-white focus-within:ring-4 focus-within:ring-primary/60",
          lg ? "h-16 px-6 text-lg" : "h-11 px-4 text-sm",
        )}
      >
        <Search
          aria-hidden
          className={cn("shrink-0 text-muted-foreground", lg ? "size-5" : "size-4")}
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          placeholder="Search any game on Steam…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
        />
        {loading && (
          <Loader2
            aria-label="Loading results"
            className={cn("shrink-0 animate-spin text-primary", lg ? "size-5" : "size-4")}
          />
        )}
      </div>

      <div
        className={cn(
          "light-surface absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl shadow-black/40",
          !expanded && !showIntro && "hidden",
        )}
      >
        {showIntro && intro}
        <ul
          id={listId}
          role="listbox"
          aria-label="Steam games"
          className={cn("max-h-96 overflow-y-auto p-1.5", results.length === 0 && "hidden")}
        >
          {results.map((game, index) => (
            <li
              key={game.id}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(game)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm",
                index === active && "bg-secondary",
              )}
            >
              <Image
                src={game.image}
                alt=""
                width={96}
                height={36}
                className="h-9 w-24 shrink-0 rounded-md border object-cover"
              />
              <span className="truncate font-medium">{game.name}</span>
            </li>
          ))}
        </ul>
        {showEmpty && (
          <p role="status" className="px-4 py-3 text-sm text-muted-foreground">
            {error?.message ?? "No games found. Try a different title."}
          </p>
        )}
      </div>
    </div>
  );
}
