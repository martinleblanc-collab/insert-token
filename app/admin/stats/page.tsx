import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bars } from "@/components/stats";
import { Facts, RangeLinks } from "@/components/stats-parts";
import { Crumbs } from "@/components/crumbs";
import { requireUser } from "@/lib/auth";
import { pickLabel } from "@/lib/picks";
import { pulse, PULSE_SINCE } from "@/lib/pulse";
import { RANGES } from "@/lib/stats";

export const metadata: Metadata = { title: "How the site is doing", robots: { index: false } };
const num = (n: number) => n.toLocaleString("en-GB");
const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");
const country = (code: string) => { try { return /^[A-Z]{2}$/.test(code) ? new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code : code; } catch { return code; } };

function Ranked({ rows }: { rows: [string, number][] }) {
  const top = rows[0]?.[1] ?? 1;
  return rows.length ? <ul className="sources">{rows.slice(0, 10).map(([name, n]) => <li key={name}><span>{name}</span><i aria-hidden="true"><b style={{ width: `${(n / top) * 100}%` }} /></i><strong>{num(n)}</strong></li>)}</ul> : <p className="muted">Nothing yet.</p>;
}
function Trios({ first, rows, link }: { first: string; rows: { name: string; v: number; p: number; s: number }[]; link?: boolean }) {
  return rows.length ? (
    <div className="table-scroll"><table className="stats-table">
      <thead><tr><th>{first}</th><th>Visitors</th><th>Played</th><th>Share that played</th><th>Signed up</th></tr></thead>
      <tbody>{rows.slice(0, 15).map((r) => <tr key={r.name}><th scope="row">{link && r.name.startsWith("/") ? <Link href={r.name}>{r.name === "/" ? "Front page" : r.name}</Link> : r.name}</th><td>{num(r.v)}</td><td>{num(r.p)}</td><td>{share(r.p, r.v)}</td><td>{num(r.s)}</td></tr>)}</tbody>
    </table></div>
  ) : <p className="muted">Nothing yet.</p>;
}

export default async function Pulse({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const [user, { days: d }] = await Promise.all([requireUser("/admin/stats"), searchParams]);
  if (!user.admin) notFound();
  const range = RANGES.find((r) => r === Number(d)) ?? 7, s = await pulse(range), { steps, all } = s;
  const funnel: [string, number][] = [["Visited the site", steps.v], ["Opened a game's page", steps.g], ["Played a game", steps.p], ["Signed up", steps.s], ["Rated a game", steps.r], ["Submitted a game", steps.c]];
  const chart = (k: "visitors" | "plays" | "joins" | "rates") => s.days.map((x) => ({ day: x.day, n: x[k] }));
  return (
    <div className="wrap page">
      <Crumbs items={[["Admin", "/admin"]]} here="How the site is doing" />
      <h1>How the site is doing</h1>
      <RangeLinks base="/admin/stats" range={range} />
      <Facts facts={[["Visitors", steps.v], ["Share that played", share(steps.p, steps.v)], ["Plays", s.plays], ["New members", s.joins], ["Ratings", s.rates], ["Comments", s.talks], ["New games", s.adds]]} />
      <div className="two-charts">
        <Bars title="Visitors" unit={["visitor", "visitors"]} days={chart("visitors")} /><Bars title="Plays" unit={["play", "plays"]} days={chart("plays")} />
        <Bars title="New members" unit={["new member", "new members"]} days={chart("joins")} /><Bars title="Ratings" unit={["rating", "ratings"]} days={chart("rates")} />
      </div>
      {s.days[0].day < PULSE_SINCE && <p className="hint">We started counting visitors and daily plays on {pickLabel(PULSE_SINCE)}. Members, ratings and games go back to the start.</p>}
      <section><h2>What visitors do</h2>
        <ul className="sources funnel">{funnel.map(([name, n]) => <li key={name}><span>{name}</span><i aria-hidden="true"><b style={{ width: `${steps.v ? Math.min(100, (n / steps.v) * 100) : 0}%` }} /></i><strong>{num(n)} <span className="muted">{share(n, steps.v)}</span></strong></li>)}</ul>
        <p className="hint">Everyone counts once a day for each step. People can play from a card without opening the game&apos;s page.</p>
      </section>
      <section><h2>Who comes back</h2>
        <Facts facts={[["Had been here before", share(steps.b, steps.v)], ["Were signed in", share(steps.m, steps.v)]]} />
        <p className="hint">We only know someone has been here before if they&apos;re signed in or played a game in the same browser, so the real number is higher.</p>
      </section>
      <section><h2>Where people come from</h2><Trios first="Source" rows={s.from} /><p className="hint">To see which post or newsletter works, add <code>?utm_source=name</code> to the link you share. The name then shows up here.</p></section>
      <section><h2>First page they see</h2><Trios first="Page" rows={s.page} link /></section>
      <section><h2>Games</h2>{s.games.length ? <div className="table-scroll"><table className="stats-table">
        <thead><tr><th>Game</th><th>Page visits</th><th>Plays</th><th>New players</th></tr></thead>
        <tbody>{s.games.map((g) => <tr key={g.slug}><th scope="row"><Link href={`/games/${g.slug}/stats?days=${range}`}>{g.title}</Link></th><td>{num(g.visits)}</td><td>{num(g.plays)}</td><td>{num(g.fresh)}</td></tr>)}</tbody>
      </table></div> : <p className="muted">Nothing yet.</p>}</section>
      <div className="two-charts"><section><h2>Countries</h2><Ranked rows={s.land.map(([c, n]) => [country(c), n])} /></section><section><h2>Devices</h2><Ranked rows={s.device} /></section></div>
      <section><h2>Members, all time</h2><Facts facts={[["Members", all.members], ["With a confirmed email", all.mail], ["Have rated a game", all.raters], ["Have published a game", all.makers], ["Get the weekly email", all.weekly]]} /></section>
      <p className="hint">Admins&apos; visits aren&apos;t counted while they&apos;re signed in, but their plays are.</p>
    </div>
  );
}
