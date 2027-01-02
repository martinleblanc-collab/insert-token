import "server-only";
import { cache } from "react";
import { updateDoc, getDoc, getShared, updateItem, UserError } from "./store";
import { MODELS, type Genre, type Sort } from "./site";
import { countPlayDay } from "./stats";
import { HOUSE } from "./house";
import { getHeld, isWaiting, notePlay, screen, type Held } from "./fair";

export type Game = {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  controls: string;
  prompt: string;
  genre: Genre;
  tool: string;
  /** The exact model, such as "Claude Opus 5.6". Used by the model leaderboard. */
  model?: string;
  touch: boolean;
  maker: string;
  makerName: string;
  created: number;
  updated: number;
  /** "hosted" games are stored here and play on the page. "link" games open on the maker's site. */
  kind: "hosted" | "link" | "house";
  url?: string;
  version: number;
  cover?: number;
  /** Screenshots, oldest first. Each is the name of a file under shots/. */
  shots?: string[];
  /** A short gameplay video stored here. The name of a file under clips/. */
  clip?: string;
  /** Other services the developer used, such as Magnific or Epidemic Sound. */
  services?: string[];
  /** "youtube:ID" or "vimeo:ID". */
  video?: string;
  ratingSum: number;
  ratingCount: number;
  /** How many of the ratings say "Love it". */
  loveCount?: number;
  commentCount?: number;
  /** The developer lets others take the code and publish their own version. */
  remix?: boolean;
  /** The game this one was remixed from. */
  from?: string;
  featured?: boolean;
  /** Why an admin likes it, in their own words and with their name. */
  pick?: { note: string; by: string; name: string; at: number };
  hidden?: boolean;
  /** When the people who saved it last heard about a new version. */
  told?: number;
  /** The developer closed the checklist on the game's page. */
  listOff?: boolean;
  /** The post on X that an admin added this game from. */
  post?: string;
  /** Set until a moderator approves a new game, which stays hidden meanwhile. `note` is the moderator's message to the developer. */
  review?: { state: "waiting" | "changes" | "rejected"; note?: string; at: number };
};
export type Review = {
  handle: string;
  name: string;
  rating: number;
  text: string;
  at: number;
  reply?: { text: string; at: number };
};
/** `parent` is the comment this one answers. Threads are one level deep. */
export type Comment = {
  id: string; parent?: string; handle: string; name: string; text: string; at: number;
  /** Written by the game's developer. */
  dev?: boolean;
  /** Removed, but kept as a placeholder because it has replies. */
  gone?: boolean;
};
/** A report is about a game, a comment (`comment` is its id), a review (`review` is its author) or private messages (`dm`). */
export type Report = { id: string; slug: string; review?: string; comment?: string; dm?: { by: string; about: string; lines: string[] }; reason: string; at: number };

const house = (slug: string) => HOUSE.find((g) => g.slug === slug);
export const allGames = cache(async () => {
  // What was saved about the old starter games stays in the database, but isn't shown.
  const saved = ((await getShared<Game[]>("games")) ?? []).filter((g) => g.maker !== "house" || house(g.slug));
  const have = new Set(saved.map((g) => g.slug));
  return [...saved.map((g) => ({ ...house(g.slug), ...g })), ...HOUSE.filter((g) => !have.has(g.slug))];
});
/** Return null from fn to delete the game. Does nothing if the game doesn't exist. */
export const updateGame = (slug: string, fn: (game: Game) => Game | null | Promise<Game | null>) =>
  updateItem<Game>("games", slug, (cur) => { const g = cur ?? house(slug); return g ? fn(g) : null; });
export const addGame = (game: Game) =>
  updateItem<Game>("games", game.slug, (cur) => {
    if (cur || house(game.slug)) throw new UserError("Someone just used that title. Try submitting again.");
    return game;
  });

export const getPlays = cache(async () => (await getShared<Record<string, number>>("plays")) ?? {});
/** Recent plays per game. A play counts half after a day, a quarter after two, and so on. */
type Heat = Record<string, { n: number; at: number }>;
const cool = (h: Heat[string] | undefined, now: number) => (h ? h.n * 0.5 ** ((now - h.at) / 864e5) : 0);
export const getHeat = cache(async () => {
  const now = Date.now();
  return Object.fromEntries(Object.entries((await getShared<Heat>("heat")) ?? {}).map(([slug, h]) => [slug, cool(h, now)]));
});
/** When each game was last played. */
export const getLastPlayed = cache(async () => Object.fromEntries(Object.entries((await getShared<Heat>("heat")) ?? {}).map(([slug, h]) => [slug, h.at])));
/** How many different people have played each game. */
export const getPlayers = cache(async () => (await getShared<Record<string, number>>("players")) ?? {});
/** Counts a play once a day per person. Returns how many people have played, when this was a new one. */
export async function addPlay(slug: string) {
  const { counts, first } = await notePlay(slug);
  const people = first ? (await updateDoc<Record<string, number>>("players", (p) => ({ ...p, [slug]: (p?.[slug] ?? 0) + 1 })))[slug] : 0;
  if (!counts) return people;
  const now = Date.now();
  await updateDoc<Record<string, number>>("plays", (p) => ({ ...p, [slug]: (p?.[slug] ?? 0) + 1 }));
  await updateDoc<Heat>("heat", (h) => ({ ...h, [slug]: { n: cool(h?.[slug], now) + 1, at: now } }));
  await countPlayDay(slug, first);
  return people;
}
/** Every review, also the ones waiting for a moderator. Only for moderators and the person who wrote it. */
export const getAllReviews = cache(async (slug: string) => (await getDoc<Review[]>(`reviews/${slug}`)) ?? []);
export const getReviews = cache(async (slug: string) => {
  const held = await getHeld();
  return (await getAllReviews(slug)).filter((r) => !isWaiting(held, slug, r.handle));
});

export const getComments = cache(async (slug: string) => (await getDoc<Comment[]>(`comments/${slug}`)) ?? []);

/** The starter games belong to the site, so admins speak for them. */
export const isDeveloper = (game: Game, user: { handle: string; admin?: boolean } | null) =>
  !!user && (game.maker === user.handle || (game.maker === "house" && !!user.admin));
/** True once the game itself has changed since it was added. */
export const wasUpdated = (g: Game) => g.updated > g.created;

export const publicGames = cache(async () => (await allGames()).filter((g) => !g.hidden));
export async function getGame(slug: string) {
  return (await allGames()).find((g) => g.slug === slug) ?? null;
}

/** Ratings are "Love it" or "Needs work", saved as 5 and 2. Before that they were 1 to 5 stars, which are kept as they were. */
export const LOVE = 5, WORK = 2;
export const loves = (r: Pick<Review, "rating">) => r.rating >= 4;
/** Pulls games with few ratings toward the middle, so a single "Love it" can't top the chart. */
export const score = (g: Game) => (g.ratingCount ? ((g.loveCount ?? 0) + 1.5) / (g.ratingCount + 3) : 0);
/** The share that loves it, from 0 to 1. */
export const loved = (g: Game) => (g.ratingCount ? (g.loveCount ?? 0) / g.ratingCount : 0);
/** Plays always show. A percentage needs a few ratings to mean anything, so until then pages show how many people love the game. */
export const PLAYS_FROM = 1, RATINGS_FROM = 3;
export const enoughRatings = (g: { ratingCount: number }) => g.ratingCount >= RATINGS_FROM;
export const percent = (share: number) => `${Math.round(share * 100)}%`;

export function makerStats(games: Game[], plays: Record<string, number> = {}) {
  const ratings = games.reduce((n, g) => n + g.ratingCount, 0);
  return {
    games: games.length, ratings, loved: ratings ? games.reduce((n, g) => n + (g.loveCount ?? 0), 0) / ratings : 0,
    plays: games.reduce((n, g) => n + (plays[g.slug] ?? 0), 0),
  };
}

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "");
/** Suggestions first, then every other model makers have named. */
export const modelNames = (games: Game[]) => [...new Map([...MODELS, ...games.flatMap((g) => g.model ?? [])].map((m) => [plain(m), m] as const).reverse()).values()].reverse();
/** Spells a model the way it's already spelled here, so "claude opus 5.6" and "Claude Opus 5.6" count as one. */
export const sameModel = (name: string, games: Game[]) => modelNames(games).find((m) => plain(m) === plain(name)) ?? name;

/** What a model needs before it gets a place. */
export const RANK_GAMES = 2, RANK_RATINGS = 5;
export function rankModels(games: Game[], plays: Record<string, number>) {
  const rows = [...Map.groupBy(games.filter((g) => g.model), (g) => g.model!)].map(([model, list]) => {
    const stats = makerStats(list, plays);
    const sum = list.reduce((n, g) => n + (g.loveCount ?? 0), 0);
    const best = [...list].sort((a, b) => score(b) - score(a) || (plays[b.slug] ?? 0) - (plays[a.slug] ?? 0))[0];
    // The same pull toward the middle as single games get, so a few kind ratings don't win.
    return { model, ...stats, best, score: (sum + 2.5) / (stats.ratings + 5), ranked: list.length >= RANK_GAMES && stats.ratings >= RANK_RATINGS };
  });
  return {
    ranked: rows.filter((r) => r.ranked).sort((a, b) => b.score - a.score || b.ratings - a.ratings),
    waiting: rows.filter((r) => !r.ranked).sort((a, b) => b.ratings - a.ratings || b.games - a.games || a.model.localeCompare(b.model)),
  };
}

/** Plays count half as much after a day, and the same plays weigh more for a game that just came out. Otherwise this is the same list as the most played. */
const trend = (g: Game, heat: Record<string, number>) => (heat[g.slug] ?? 0) / (1 + Math.max(0, Date.now() - g.created) / 864e5) ** 0.8;

export function sortGames(games: Game[], sort: Sort, plays: Record<string, number>, heat: Record<string, number> = {}) {
  const by: Record<Sort, (a: Game, b: Game) => number> = {
    featured: (a, b) => Number(!!b.featured) - Number(!!a.featured) || score(b) - score(a) || b.created - a.created,
    hot: (a, b) => trend(b, heat) - trend(a, heat) || b.updated - a.updated,
    new: (a, b) => b.created - a.created,
    top: (a, b) => score(b) - score(a) || b.created - a.created,
    played: (a, b) => (plays[b.slug] ?? 0) - (plays[a.slug] ?? 0) || score(b) - score(a) || a.title.localeCompare(b.title),
    updated: (a, b) => b.updated - a.updated || b.created - a.created,
  };
  return [...games].sort(by[sort]);
}

export function searchGames(games: Game[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return games;
  const rank = (g: Game) => {
    let total = 0;
    for (const w of words) {
      const s =
        (g.title.toLowerCase().includes(w) ? 6 : 0) +
        (`${g.genre} ${g.tool} ${g.model ?? ""}`.toLowerCase().includes(w) ? 4 : 0) +
        (`${g.maker} ${g.makerName}`.toLowerCase().includes(w) ? 3 : 0) +
        (g.tagline.toLowerCase().includes(w) ? 2 : 0) +
        (`${g.description} ${g.prompt} ${(g.services ?? []).join(" ")}`.toLowerCase().includes(w) ? 1 : 0);
      if (!s) return 0;
      total += s;
    }
    return total;
  };
  return games.map((g) => [rank(g), g] as const).filter(([r]) => r).sort((a, b) => b[0] - a[0]).map(([, g]) => g);
}

/** Recounts from the reviews themselves, inside the write, so the average can't drift. Ratings waiting for a moderator don't count. */
export async function refreshRating(slug: string) {
  const game = await getGame(slug), all = (await getDoc<Review[]>(`reviews/${slug}`)) ?? [];
  if (game) await screen(game, all);
  if ((await getDoc<Held[]>("held"))?.some((h) => h.slug === slug && !all.some((r) => r.handle === h.handle)))
    await updateDoc<Held[]>("held", (list) => (list ?? []).filter((h) => h.slug !== slug || all.some((r) => r.handle === h.handle)));
  await updateGame(slug, async (g) => {
    const held = (await getDoc<Held[]>("held")) ?? [];
    const reviews = ((await getDoc<Review[]>(`reviews/${slug}`)) ?? []).filter((r) => !isWaiting(held, slug, r.handle));
    return { ...g, ratingCount: reviews.length, ratingSum: reviews.reduce((s, r) => s + r.rating, 0), loveCount: reviews.filter(loves).length };
  });
}

export const refreshComments = (slug: string) =>
  updateGame(slug, async (g) => ({ ...g, commentCount: ((await getDoc<Comment[]>(`comments/${slug}`)) ?? []).filter((c) => !c.gone).length }));
