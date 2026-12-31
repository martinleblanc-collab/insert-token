import type { Metadata } from "next";
import Link from "next/link";
import { Grid } from "@/components/bits";
import { Recent } from "@/components/recent";
import { requireUser } from "@/lib/auth";
import { publicGames } from "@/lib/games";

export const metadata: Metadata = { title: "Saved games", robots: { index: false } };
export default async function Saved() {
  const user = await requireUser("/saved");
  const all = await publicGames();
  const games = (user.saved ?? []).flatMap((slug) => all.find((g) => g.slug === slug) ?? []);
  return (
    <div className="wrap page browse">
      <div className="browse-top"><h1>Saved games</h1><p className="muted count">{games.length === 1 ? "1 game" : `${games.length} games`}</p></div>
      {games.length ? <Grid games={games} /> : (
        <div className="empty"><h2>Nothing saved yet</h2><p>Choose the bookmark on a game to save it here. Only you can see this list.</p><div className="row"><Link className="btn" href="/games">Browse games</Link></div></div>
      )}
      <Recent max={8} />
    </div>
  );
}
