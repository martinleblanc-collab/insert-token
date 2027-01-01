import type { Metadata } from "next";
import Link from "next/link";
import { Grid } from "@/components/bits";
import { Recent } from "@/components/recent";
import { Avatar } from "@/components/avatar";
import { requireUser, type User } from "@/lib/auth";
import { publicGames } from "@/lib/games";
import { getDoc } from "@/lib/store";

export const metadata: Metadata = { title: "Saved games", robots: { index: false } };
export default async function Saved() {
  const user = await requireUser("/saved");
  const all = await publicGames();
  const games = (user.saved ?? []).flatMap((slug) => all.find((g) => g.slug === slug) ?? []);
  const people = (await Promise.all((user.following ?? []).slice(0, 100).map((h) => getDoc<User>(`users/${h}`)))).filter((p) => !!p && !p.banned) as User[];
  const counts = (n: number) => (n === 1 ? "1 game" : n ? `${n} games` : "No games yet");
  return (
    <div className="wrap page browse">
      <div className="browse-top"><h1>Saved games</h1><p className="muted count">{games.length === 1 ? "1 game" : `${games.length} games`}</p></div>
      {games.length ? <Grid games={games} /> : (
        <div className="empty"><h2>Nothing saved yet</h2><p>Choose the bookmark on a game to save it here. Only you can see this list, and we tell you when a saved game gets a new version.</p><div className="row"><Link className="btn" href="/games">Browse games</Link></div></div>
      )}
      {people.length > 0 && <section><h2>Developers you follow</h2><ul className="threads follow-list">{people.map((p) => <li key={p.handle}><Avatar user={p} size={40} /><div><Link href={`/u/${p.handle}`}>{p.name}</Link><p className="small">{counts(all.filter((g) => g.maker === p.handle).length)}</p></div></li>)}</ul></section>}
      <Recent max={8} />
    </div>
  );
}
