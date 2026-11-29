export function GamePageSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-20">
      <span className="sr-only">Loading game details…</span>
      <div className="flex flex-col gap-8 md:flex-row md:items-center">
        <div className="aspect-[460/215] w-full shrink-0 animate-pulse rounded-2xl bg-secondary md:w-[420px]" />
        <div className="flex flex-1 flex-col gap-4">
          <div className="h-6 w-40 animate-pulse rounded-full bg-secondary" />
          <div className="h-10 w-3/4 animate-pulse rounded-lg bg-secondary" />
          <div className="h-16 w-full animate-pulse rounded-lg bg-secondary" />
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-secondary" />
        <div className="h-28 w-full animate-pulse rounded-2xl bg-secondary" />
        <div className="h-96 w-full animate-pulse rounded-2xl bg-secondary" />
      </div>
    </div>
  );
}
