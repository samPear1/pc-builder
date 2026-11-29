import type { NextRequest } from "next/server";
import { searchSteamGames } from "@/lib/steam";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);

  if (q.length < 2) {
    return Response.json({ results: [] });
  }

  try {
    const results = await searchSteamGames(q);
    return Response.json({ results: results.slice(0, 8) });
  } catch {
    return Response.json(
      { error: "Steam search is unavailable right now." },
      { status: 502 },
    );
  }
}
