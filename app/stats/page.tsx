import type { Metadata } from "next";
import Link from "next/link";
import { Charts, Facts, RangeLinks } from "@/components/stats-parts";
import { Checklist } from "@/components/checklist";
import { requireUser } from "@/lib/auth";
import { allGames, loved, percent } from "@/lib/games";
import { gameStats, readRange } from "@/lib/stats";

export const metadata: Metadata = { title: "Your stats", robots: { index: false } };

export default async function Stats({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const [user, { days: d }] = await Promise.all([requireUser("/stats"), searchParams]);
  const range = readRange(d), games = (await allGames()).filter((g) => g.maker === user.handle);
  const rows = (await Promise.all(games.map(async (game) => ({ game, s: await gameStats(game, range) })))).sort((a, b) => b.s.plays - a.s.plays || b.s.visits - a.s.visits || b.s.all.plays - a.s.all.plays);
  if (!rows.length) return (
    <div className="wrap page narrow"><h1>Your stats</h1><p className="lead">Publish a game, and you&apos;ll see here how many people visit and play it.</p><div className="row"><Link className="btn" href="/submit">Submit a game</Link></div><Checklist user={user} wide /></div>
  );
  const sum = (k: "visits" | "plays" | "fresh" | "ratings" | "comments") => rows.reduce((n, r) => n + r.s[k], 0);
  const days = rows[0].s.days.map((x, i) => ({ ...x, visits: rows.reduce((n, r) => n + r.s.days[i].visits, 0), plays: rows.reduce((n, r) => n + r.s.days[i].plays, 0) }));
  return (
    <div className="wrap page">
      <h1>Your stats</h1>
      <p className="lead">How your {rows.length === 1 ? "game is" : `${rows.length} games are`} doing. Only you and the site&apos;s admins can see this.</p>
      {games.length === 1 && !(games[0].hidden && !games[0].review) && <Checklist user={user} game={games[0]} wide />}
      <RangeLinks base="/stats" range={range} />
      <Facts facts={[["Page visits", sum("visits")], ["Plays", sum("plays")], ["New players", sum("fresh")], ["Ratings", sum("ratings")], ["Comments", sum("comments")]]} />
      <Charts days={days} />
      <section><h2>Your games</h2>
        <div className="table-scroll"><table className="stats-table">
          <thead><tr><th>Game</th><th>Visits</th><th>Plays</th><th>New players</th><th>Love it</th><th>Comments</th><th>Plays, all time</th></tr></thead>
          <tbody>{rows.map(({ game, s }) => (
            <tr key={game.slug}><th scope="row"><Link href={`/games/${game.slug}/stats?days=${range}`}>{game.title}</Link>{game.hidden && <span className="muted"> not public</span>}</th><td>{s.visits.toLocaleString("en-GB")}</td><td>{s.plays.toLocaleString("en-GB")}</td><td>{s.fresh.toLocaleString("en-GB")}</td><td>{game.ratingCount ? `${percent(loved(game))} (${game.ratingCount})` : "None"}</td><td>{s.comments}</td><td>{s.all.plays.toLocaleString("en-GB")}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="hint">Visits, plays, new players and comments are for the last {range} days. A person counts once a day per game. Your own visits don&apos;t count.</p>
      </section>
    </div>
  );
}
