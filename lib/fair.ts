// Who played what, and which ratings to hold back. Two rules keep rankings honest:
// a rating only counts from someone who has played the game, and a rating that looks like
// one person with several accounts waits for a moderator.
import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getUser, sign, type User } from "./auth";
import type { Game, Review } from "./games";
import { getDoc, updateDoc } from "./store";
import { tellTeam } from "./team";

const COOKIE = "played";
const KEEP = 24;
const DAY = 864e5;
type Player = User & { played?: string[] };

const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
/** A scrambled code for the visitor's network. The address itself is never stored. */
const network = async () => sign(`net:${await ip()}`).slice(0, 24);
const playKey = (slug: string, who: string) => `played/${slug}-${sign(`player:${who}`).slice(0, 24)}`;
/** What this browser played, newest first: "star-hop:20819" is a game and the day it last counted. Older cookies have no day. */
const cookieGames = async () => ((await cookies()).get(COOKIE)?.value ?? "").split(",").filter((s) => /^[a-z0-9-]{1,80}(:\d{1,6})?$/.test(s)).map((s) => { const [slug, day] = s.split(":"); return { slug, day: Number(day) || 0 }; });
const cookieList = async () => (await cookieGames()).map((g) => g.slug);
/** Plays without an account from one network, per game and day. Enough for a family or an office, too few to push a game up. */
const NET_PLAYS = 10;

/** Remembers which accounts use a network, for 30 days. */
async function linkNetwork(user: User) {
  const key = `nets/${await network()}`, now = Date.now();
  const cur = await getDoc<Record<string, number>>(key);
  if (cur?.[user.handle] && cur[user.handle] > now - DAY) return;
  await updateDoc<Record<string, number>>(key, (all) => ({ ...Object.fromEntries(Object.entries(all ?? {}).filter(([, at]) => at > now - 30 * DAY)), [user.handle]: now }), { ttlDays: 30 });
}

/** True when this browser played something on an earlier day. */
export const playedBefore = async () => { const day = Math.floor(Date.now() / DAY); return (await cookieGames()).some((g) => g.day < day); };

/** True the first time this visitor does something with a game today. Forgotten after two days. */
export async function firstToday(what: string, slug: string) {
  const user = await getUser(), today = Math.floor(Date.now() / DAY);
  let first = false;
  await updateDoc<{ day: number }>(`${what}/${slug}-${sign(`player:${user ? `u:${user.handle}` : `n:${await ip()}|${(await headers()).get("user-agent") ?? ""}`}`).slice(0, 24)}`, (cur) => { first = cur?.day !== today; return { day: today }; }, { ttlDays: 2 });
  return first;
}

/** Notes a play. `counts` is true once a day per person, `first` when they're new to the game. Without an account, a person is a browser. */
export async function notePlay(slug: string): Promise<{ counts: boolean; first: boolean }> {
  const user = (await getUser()) as Player | null;
  const today = Math.floor(Date.now() / DAY);
  let counts = false, first = false;
  const latest = (list: string[]) => [slug, ...list.filter((s) => s !== slug)].slice(0, KEEP);
  if (user) {
    await updateDoc<{ day: number }>(playKey(slug, `u:${user.handle}`), (cur) => {
      first = !cur;
      counts = cur?.day !== today;
      return { day: today };
    }, { ttlDays: 365 });
    await linkNetwork(user);
    if (user.played?.[0] !== slug) await updateDoc<Player>(`users/${user.handle}`, (u) => ({ ...(u ?? user), played: latest(u?.played ?? []) }));
  } else {
    const games = await cookieGames(), old = games.find((g) => g.slug === slug);
    first = !old;
    counts = old?.day !== today;
    if (counts) await updateDoc<{ day: number; n: number }>(`playnet/${slug}-${await network()}`, (cur) => {
      const n = cur?.day === today ? cur.n : 0;
      counts = n < NET_PLAYS;
      return { day: today, n: counts ? n + 1 : n };
    }, { ttlDays: 2 });
    first &&= counts;
    (await cookies()).set(COOKIE, [{ slug, day: today }, ...games.filter((g) => g.slug !== slug)].slice(0, KEEP).map((g) => (g.day ? `${g.slug}:${g.day}` : g.slug)).join(","), { httpOnly: true, secure: !!process.env.VERCEL, sameSite: "lax", path: "/", maxAge: 180 * 86400 });
  }
  return { counts, first };
}

/** The games this person played last, newest first. What they played before signing in comes after. */
export const recentSlugs = cache(async () => [...new Set([...(((await getUser()) as Player | null)?.played ?? []), ...(await cookieList())])]);
export const hasPlayed = async (slug: string) => (await recentSlugs()).includes(slug) || (await playedAs(slug));
async function playedAs(slug: string) {
  const user = await getUser();
  return !!user && !!(await getDoc(playKey(slug, `u:${user.handle}`)));
}

/* ---------- Held ratings ---------- */

export type Held = { slug: string; handle: string; why: keyof typeof WHY; at: number; ok?: boolean };
export const WHY = {
  unplayed: "This account hasn't played the game.",
  maker: "The account shares a network with the game's developer.",
  twin: "Another account on the same network has rated this game.",
  burst: "The game got many ratings within an hour.",
} as const;
export const getHeld = cache(async () => (await getDoc<Held[]>("held")) ?? []);
export const isWaiting = (held: Held[], slug: string, handle: string) => held.some((h) => h.slug === slug && h.handle === handle && !h.ok);

/** Looks at the rating the signed-in person just gave. Someone a moderator approved once for a game isn't checked again. */
export async function screen(game: Game, reviews: Review[]) {
  const user = await getUser();
  const mine = user && reviews.find((r) => r.handle === user.handle && r.at > Date.now() - 60_000);
  if (!user || !mine) return;
  await linkNetwork(user);
  const near = (await getDoc<Record<string, number>>(`nets/${await network()}`)) ?? {};
  const others = reviews.filter((r) => r.handle !== user.handle);
  const why: Held["why"] | null = near[game.maker] ? "maker" : others.some((r) => near[r.handle]) ? "twin" : !(await hasPlayed(game.slug)) ? "unplayed"
    : others.filter((r) => r.at > Date.now() - 3_600_000).length >= 10 ? "burst" : null;
  const same = (h: Held) => h.slug === game.slug && h.handle === user.handle;
  if (why) tellTeam(`A rating of ${game.title} is held back and needs a look.`, user.handle);
  if (why || (await getHeld()).some((h) => same(h) && !h.ok))
    await updateDoc<Held[]>("held", (all) => {
      const list = all ?? [];
      if (list.some((h) => same(h) && h.ok)) return list;
      return [...(why ? [{ slug: game.slug, handle: user.handle, why, at: Date.now() }] : []), ...list.filter((h) => !same(h))];
    });
}
