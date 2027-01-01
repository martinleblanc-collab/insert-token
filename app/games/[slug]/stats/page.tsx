import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/crumbs";
import { Inside } from "@/components/inside";
import { siteUrl } from "@/lib/site";
import { Charts, Facts, RangeLinks } from "@/components/stats-parts";
import { requireUser } from "@/lib/auth";
import { allGames, loved, percent, getGame } from "@/lib/games";
import { pickLabel } from "@/lib/picks";
import { canSeeStats, gameStats, readRange } from "@/lib/stats";

export const metadata: Metadata = { title: "Stats", robots: { index: false } };

export default async function Stats({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ days?: string }> }) {
  const [{ slug }, { days: d }] = await Promise.all([params, searchParams]);
  const user = await requireUser(`/games/${slug}/stats`), game = await getGame(slug);
  if (!game || !canSeeStats(game, user)) notFound();
  const range = readRange(d), s = await gameStats(game, range), own = game.maker === user.handle;
  const remixes = (await allGames()).filter((g) => g.from === slug && !g.hidden).length;
  const most = s.from[0]?.[1] ?? 1;
  return (
    <div className="wrap page">
      <Crumbs items={own ? [["Your stats", "/stats"]] : [["Admin", "/admin"]]} here={game.title} />
      <div className="browse-top"><h1>{game.title}</h1><Link className="browse-clear" href={`/games/${slug}`}>Open the game&apos;s page</Link></div>
      <p className="lead">{own ? "Only you and the site's admins can see this." : `By ${game.makerName}. You see this because you're an admin.`}</p>
      <RangeLinks base={`/games/${slug}/stats`} range={range} />
      <Facts facts={[["Page visits", s.visits], ["Plays", s.plays], ["New players", s.fresh], ["Ratings", s.ratings], ["Comments", s.comments]]} />
      <Charts days={s.days} />
      <Inside game={game} s={s.inside} origin={siteUrl()} />
      <section><h2>Where visitors come from</h2>
        {s.from.length ? <ul className="sources">{s.from.slice(0, 12).map(([name, n]) => <li key={name}><span>{name}</span><i aria-hidden="true"><b style={{ width: `${(n / most) * 100}%` }} /></i><strong>{n.toLocaleString("en-GB")}</strong></li>)}</ul>
          : <p className="muted">No visits yet. Share the game&apos;s page, and you&apos;ll see here which sites people come from.</p>}
        {s.from.length > 0 && <p className="hint">Apps and private browsers often don&apos;t say where someone came from.</p>}
      </section>
      <section><h2>All time</h2><Facts facts={[["Plays", s.all.plays], ["Players", s.all.players], ["Love it", game.ratingCount ? `${percent(loved(game))} of ${game.ratingCount}` : "None yet"], ["Remixes", remixes]]} /></section>
      <section><h2>Day by day</h2>
        <details className="inline-form"><summary>See the numbers in a table</summary><div className="table-scroll"><table className="stats-table">
          <thead><tr><th>Day</th><th>Visits</th><th>Plays</th><th>New players</th></tr></thead>
          <tbody>{[...s.days].reverse().map((x) => <tr key={x.day}><th scope="row">{pickLabel(x.day)}</th><td>{x.visits}</td><td>{x.plays}</td><td>{x.fresh}</td></tr>)}</tbody>
        </table></div></details>
        <p className="hint">A person counts once a day. {game.kind === "link" ? "A play is a click on Play here. Sessions count everyone who opens the game on your site." : "A play counts after ten seconds in the game."} Plays also come from people who press Play on a card, without visiting the page.</p>
      </section>
    </div>
  );
}
