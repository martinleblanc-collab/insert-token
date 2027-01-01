// Day by day numbers for a game's developer. Only counts: nothing here says who visited or played.
import "server-only";
import type { User } from "./auth";
import { getComments, getPlayers, getPlays, getReviews, type Game } from "./games";
import { today } from "./picks";
import { LENGTHS, type Play, type Problem } from "./sessions";
import { TIME_ZONE } from "./site";
import { getDoc, updateDoc } from "./store";

/** v: visits to the game's page, p: plays, n: players who never played it before, f: where visits came from. */
type Day = Play & { v?: number; p?: number; n?: number; f?: Record<string, number> };
/** `wrong`: errors by their text. `heard`: the site that last sent something with our script. */
export type StatsDoc = { days: Record<string, Day>; wrong?: Record<string, Problem>; heard?: { host: string; at: number }; /** When the developer last heard about an error. */ warned?: number };
export const statsKey = (slug: string) => `stats/${slug}`;
/** Before this day only the totals were counted. */
export const COUNTING_SINCE = "2027-01-01";
export const RANGES = [7, 30, 90] as const;
const KEEP = 400, SOURCES = 20;

const add = (slug: string, fn: (d: Day) => Day) => updateDoc<StatsDoc>(statsKey(slug), (cur) => {
  const key = today(), days = { ...cur?.days, [key]: fn(cur?.days[key] ?? {}) };
  return { ...cur, days: Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)).slice(-KEEP)) };
});
export const countPlayDay = (slug: string, first: boolean) => add(slug, (d) => ({ ...d, p: (d.p ?? 0) + 1, ...(first ? { n: (d.n ?? 0) + 1 } : {}) }));
export const countVisit = (slug: string, from: string) => add(slug, (d) => {
  const f = d.f ?? {}, name = f[from] || Object.keys(f).length < SOURCES ? from : "Other sites";
  return { ...d, v: (d.v ?? 0) + 1, f: { ...f, [name]: (f[name] ?? 0) + 1 } };
});

export const dayOf = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
export const canSeeStats = (game: Game, user: User | null) => !!user && (game.maker === user.handle || !!user.admin);
export const readRange = (v: unknown) => RANGES.find((r) => r === Number(v)) ?? 30;

export type GameStats = Awaited<ReturnType<typeof gameStats>>;
export async function gameStats(game: Game, range: number) {
  const [doc, reviews, comments, plays, players] = await Promise.all([getDoc<StatsDoc>(statsKey(game.slug)), getReviews(game.slug), getComments(game.slug), getPlays(), getPlayers()]);
  const end = Date.parse(today());
  const days = Array.from({ length: range }, (_, i) => new Date(end - (range - 1 - i) * 864e5).toISOString().slice(0, 10))
    .map((day) => { const d = doc?.days[day]; return { day, visits: d?.v ?? 0, plays: d?.p ?? 0, fresh: d?.n ?? 0, from: d?.f ?? {}, sessions: d?.s ?? 0 }; });
  const within = (t: number) => dayOf(t) >= days[0].day;
  const sum = (k: "visits" | "plays" | "fresh") => days.reduce((n, d) => n + d[k], 0);
  const from: Record<string, number> = {};
  for (const d of days) for (const [k, n] of Object.entries(d.from)) from[k] = (from[k] ?? 0) + n;
  const parts = days.flatMap((d) => doc?.days[d.day] ?? []), total = (k: "s" | "t" | "x") => parts.reduce((n, d) => n + (d[k] ?? 0), 0);
  const steps: Record<string, number> = {};
  for (const d of parts) for (const [k, n] of Object.entries(d.ev ?? {})) steps[k] = (steps[k] ?? 0) + n;
  const column = (k: "b" | "l", i: number) => parts.reduce((n, d) => n + (d[k]?.[i] ?? 0), 0);
  const inside = {
    sessions: total("s"), seconds: total("t"), withErrors: Math.min(total("x"), total("s")), lengths: LENGTHS.map((name, i) => [name, column("b", i)] as const), fast: column("l", 0), slow: column("l", 1),
    steps: Object.entries(steps).sort((a, b) => b[1] - a[1]), heard: doc?.heard,
    /** Of the version people play now. */
    errors: Object.entries(doc?.wrong ?? {}).filter(([, e]) => e.v === game.version && within(e.at)).map(([text, e]) => ({ text, n: e.n, at: e.at })).sort((a, b) => b.n - a.n),
  };
  return {
    inside, days, from: Object.entries(from).sort((a, b) => b[1] - a[1]),
    visits: sum("visits"), plays: sum("plays"), fresh: sum("fresh"),
    ratings: reviews.filter((r) => within(r.at)).length,
    comments: comments.filter((c) => !c.gone && !c.dev && within(c.at)).length,
    all: { plays: plays[game.slug] ?? 0, players: players[game.slug] ?? 0 },
  };
}
