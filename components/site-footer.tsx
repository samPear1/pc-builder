import { cn } from "@/lib/utils";

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("mt-auto border-t", className)}>
      <div className="mx-auto w-full max-w-6xl px-6 py-4">
        <p className="text-xs text-muted-foreground">
          Game data provided by Steam. Not affiliated with Valve Corporation.
        </p>
      </div>
    </footer>
  );
}
