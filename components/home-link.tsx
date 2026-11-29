import Link from "next/link";
import { Flame } from "lucide-react";

export function HomeLink() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary">
        <Flame aria-hidden className="size-4.5 text-primary-foreground" />
      </span>
      <span className="font-display text-lg font-semibold tracking-[-0.05em]">ForgeRig</span>
    </Link>
  );
}
