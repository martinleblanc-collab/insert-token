import "server-only";
import { cache } from "react";
import type { Game } from "./games";
import { getDoc } from "./store";
import { TIME_ZONE } from "./site";

export type Pick = { slug: string; note: string };
/** Keys are "2026-12-30" for days and "2026-12" for months. */
export type Picks = { day: Record<string, Pick>; month: Record<string, Pick> };

export const getPicks = cache(async (): Promise<Picks> => (await getDoc<Picks>("picks")) ?? { day: {}, month: {} });

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const pickLabel = (key: string) =>
  new Date(`${key.length === 7 ? `${key}-01` : key}T12:00:00Z`).toLocaleDateString("en-GB", { ...(key.length === 7 ? {} : { day: "numeric" }), month: "long", year: "numeric", timeZone: "UTC" });

/** Today's pick. Without one, the featured games take turns. */
export const turns = (games: Game[]) => {
  const pool = games.filter((g) => g.featured && g.kind !== "link").sort((a, b) => a.slug.localeCompare(b.slug));
  const day = Math.floor(Date.parse(today()) / 864e5) + 1;
  return pool.map((_, i) => pool[(day + i) % pool.length]);
};
export const gameOfDay = (games: Game[], picks: Picks) => games.find((g) => g.slug === picks.day[today()]?.slug) ?? turns(games)[0];

/** Current and past picks, newest first. Scheduled ones stay secret until their day. */
export function pastPicks(picks: Picks, kind: keyof Picks) {
  const now = today().slice(0, kind === "day" ? 10 : 7);
  return Object.entries(picks[kind]).filter(([k]) => k <= now).sort(([a], [b]) => b.localeCompare(a)).map(([key, p]) => ({ key, ...p }));
}
