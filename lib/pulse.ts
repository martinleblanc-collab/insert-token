// How the whole site is doing, for its admins. Counts people, never follows them:
// a visitor is a scrambled code that changes every day and is deleted after two days.
import "server-only";
import { headers } from "next/headers";
import { getUser, sign } from "./auth";
import { playedBefore } from "./fair";
import { allGames, type Comment, type Review } from "./games";
import { today } from "./picks";
import { dayOf, type StatsDoc } from "./stats";
import { listDocs, updateDoc } from "./store";

/** v: visited, g: opened a game's page, p: played, s: signed up, r: rated, c: submitted a game, b: had been here before, m: signed in. */
export type Step = "v" | "g" | "p" | "s" | "r" | "c" | "b" | "m";
type Trio = { v?: number; p?: number; s?: number };
type Day = { n: Partial<Record<Step, number>>; from?: Record<string, Trio>; page?: Record<string, Trio>; land?: Record<string, number>; device?: Record<string, number> };
type Visitor = Partial<Record<Step, 1>> & { from?: string; page?: string };
export const PULSE_SINCE = "2027-01-01";
const SHOWN = 60;

const plus = (all: Record<string, number> = {}, key: string) => { const k = key in all || Object.keys(all).length < SHOWN ? key : "Other"; return { ...all, [k]: (all[k] ?? 0) + 1 }; };
const plusTrio = (all: Record<string, Trio> = {}, key: string, step: keyof Trio) => { const k = key in all || Object.keys(all).length < SHOWN ? key : "Other"; return { ...all, [k]: { ...all[k], [step]: (all[k]?.[step] ?? 0) + 1 } }; };

/** Notes that today's visitor did something, once a day each. `came` is where they came from and the first page they saw. Admins don't count. */
export async function mark(steps: Step[], came?: { from: string; page: string }) {
  try {
    const user = await getUser(), h = await headers(), agent = h.get("user-agent") ?? "";
    if (user?.admin || /bot|crawl|spider|preview|headless/i.test(agent)) return;
    const day = today(), who = sign(`visitor:${day}:${h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"}|${agent}`).slice(0, 24);
    let fresh: Step[] = [], me: Visitor = {};
    await updateDoc<Visitor>(`today/${day}-${who}`, (cur) => {
      fresh = steps.filter((s) => !cur?.[s]);
      me = { ...cur, ...(came && !cur?.from ? came : {}), ...Object.fromEntries(steps.map((s) => [s, 1])) };
      return me;
    }, { ttlDays: 2 });
    if (!fresh.length) return;
    const land = h.get("x-vercel-ip-country") ?? "Unknown", device = /iPad|Tablet/i.test(agent) ? "Tablet" : /Mobi|Android|iPhone/i.test(agent) ? "Phone" : "Computer";
    await updateDoc<Day>(`pulse/${day}`, (cur) => {
      const next: Day = { ...cur, n: { ...cur?.n } };
      for (const s of fresh) {
        next.n[s] = (next.n[s] ?? 0) + 1;
        if (s === "v") { next.land = plus(next.land, land); next.device = plus(next.device, device); }
        if (me.from && me.page && (s === "v" || s === "p" || s === "s")) { next.from = plusTrio(next.from, me.from, s); next.page = plusTrio(next.page, me.page, s); }
      }
      return next;
    });
  } catch (e) { console.error("pulse", e); }
}
export async function markVisit(from: string, page: string) {
  const user = await getUser(), back = user ? dayOf(user.created) < today() : await playedBefore();
  await mark(["v", ...(/^\/games\/[^/]+$/.test(page) ? ["g" as const] : []), ...(back ? ["b" as const] : []), ...(user ? ["m" as const] : [])], { from, page });
}

const STEPS: Step[] = ["v", "g", "p", "s", "r", "c", "b", "m"];
export async function pulse(range: number) {
  const end = Date.parse(today()), list = Array.from({ length: range }, (_, i) => new Date(end - (range - 1 - i) * 864e5).toISOString().slice(0, 10)), start = list[0];
  const [docs, users, reviews, comments, stats, games, weekly] = await Promise.all([listDocs<Day>("pulse/"), listDocs<{ created: number; email?: string; reviewed?: string[]; unclaimed?: string }>("users/"), listDocs<Review[]>("reviews/"), listDocs<Comment[]>("comments/"), listDocs<StatsDoc>("stats/"), allGames(), listDocs<Record<string, unknown>>("weekly/people")]);
  const byDay = new Map(docs.map((d) => [d.key.slice(6), d.value]));
  const count = (times: number[]) => { const m = new Map<string, number>(); for (const t of times) { const d = dayOf(t); m.set(d, (m.get(d) ?? 0) + 1); } return m; };
  const members = users.map((u) => u.value).filter((u) => !u.unclaimed), rated = reviews.flatMap((r) => r.value), said = comments.flatMap((c) => c.value).filter((c) => !c.gone);
  const joins = count(members.map((u) => u.created)), rates = count(rated.map((r) => r.at)), talks = count(said.map((c) => c.at)), adds = count(games.filter((g) => g.maker !== "house" && !g.hidden).map((g) => g.created));
  const plays = new Map<string, number>(), perGame: { slug: string; title: string; visits: number; plays: number; fresh: number }[] = [];
  for (const { key, value } of stats) {
    const game = games.find((g) => g.slug === key.slice(6));
    const row = { slug: key.slice(6), title: game?.title ?? "", visits: 0, plays: 0, fresh: 0 };
    for (const [d, x] of Object.entries(value.days)) if (d >= start) { plays.set(d, (plays.get(d) ?? 0) + (x.p ?? 0)); row.visits += x.v ?? 0; row.plays += x.p ?? 0; row.fresh += x.n ?? 0; }
    if (game && !game.hidden) perGame.push(row);
  }
  const days = list.map((day) => ({ day, visitors: byDay.get(day)?.n.v ?? 0, plays: plays.get(day) ?? 0, joins: joins.get(day) ?? 0, rates: rates.get(day) ?? 0, talks: talks.get(day) ?? 0, adds: adds.get(day) ?? 0 }));
  const inside = list.flatMap((d) => byDay.get(d) ?? []);
  const sum = (k: "visitors" | "plays" | "joins" | "rates" | "talks" | "adds") => days.reduce((n, d) => n + d[k], 0);
  const steps = Object.fromEntries(STEPS.map((s) => [s, inside.reduce((n, d) => n + (d.n[s] ?? 0), 0)])) as Record<Step, number>;
  const trio = (k: "from" | "page") => {
    const all: Record<string, Required<Trio>> = {};
    for (const d of inside) for (const [name, t] of Object.entries(d[k] ?? {})) { const x = (all[name] ??= { v: 0, p: 0, s: 0 }); x.v += t.v ?? 0; x.p += t.p ?? 0; x.s += t.s ?? 0; }
    return Object.entries(all).map(([name, t]) => ({ name, ...t })).sort((a, b) => b.v - a.v);
  };
  const tally = (k: "land" | "device") => { const all: Record<string, number> = {}; for (const d of inside) for (const [n, x] of Object.entries(d[k] ?? {})) all[n] = (all[n] ?? 0) + x; return Object.entries(all).sort((a, b) => b[1] - a[1]); };
  return {
    days, steps, from: trio("from"), page: trio("page"), land: tally("land"), device: tally("device"),
    plays: sum("plays"), joins: sum("joins"), rates: sum("rates"), talks: sum("talks"), adds: sum("adds"),
    games: perGame.sort((a, b) => b.plays - a.plays || b.visits - a.visits).slice(0, 15),
    all: { members: members.length, mail: members.filter((u) => u.email).length, raters: members.filter((u) => u.reviewed?.length).length, makers: new Set(games.filter((g) => g.maker !== "house" && !g.hidden && !g.maker.startsWith("x-")).map((g) => g.maker)).size, weekly: Object.keys(weekly[0]?.value ?? {}).length },
  };
}
