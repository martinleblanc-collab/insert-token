// Notifications. Each member has one document with their latest ones.
// They hold no text from reviews or comments, so something a moderator removes doesn't live on here.
import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import type { User } from "./auth";
import { alert, emailOn, type MailKind } from "./email";
import { getGame } from "./games";
import { getInbox } from "./messages";
import type { Held } from "./fair";
import { isUnclaimed, SITE } from "./site";
import { getDoc, updateDoc } from "./store";

export type Note = {
  id: string; at: number; seen?: boolean;
  kind: "review" | "comment" | "reply" | "answer" | "remix" | "day" | "month" | "featured" | "milestone" | "follow" | "release" | "update" | "approved" | "changes" | "rejected" | "skill" | "errors";
  /** The game it's about. For a remix, the new game. For a skill, the skill. Empty for a new follower. */
  slug: string;
  /** How many people have played, for a milestone. */
  n?: number;
  /** Who did it. Empty for picks. */
  by?: string;
  /** Set when that person is the game's developer. */
  dev?: boolean;
};
const KEEP = 100;

export const getNotes = cache(async (handle: string) => (await getDoc<Note[]>(`notes/${handle}`)) ?? []);
export const unseenCount = async (handle: string) => (await getNotes(handle)).filter((n) => !n.seen).length;

/** Never throws: a missed notification must not undo the review or comment that caused it. */
export async function notify(to: string, note: Omit<Note, "id" | "at" | "seen">) {
  if (!to || to === "house" || isUnclaimed(to) || to === note.by) return;
  try {
    // A review that waits for a moderator is announced when it's approved.
    if (note.kind === "review" && (await getDoc<Held[]>("held"))?.some((h) => h.slug === note.slug && h.handle === note.by && !h.ok)) return;
    if (note.by && (await getInbox(to)).blocked.includes(note.by)) return;
    let quiet = true;
    await updateDoc<Note[]>(`notes/${to}`, (all) => {
      quiet = !all?.some((n) => !n.seen && mailFor(n.kind) === mailFor(note.kind));
      // Five comments in a row from one person is one notification.
      const rest = (all ?? []).filter((n) => n.seen || n.kind !== note.kind || n.slug !== note.slug || n.by !== note.by);
      return [{ ...note, id: randomUUID(), at: Date.now() }, ...rest].slice(0, KEEP);
    });
    await email(to, note, quiet);
  } catch (e) {
    console.error("notify", e);
  }
}
const mailFor = (kind: Note["kind"]): MailKind => MAIL_FOR[kind] ?? "status";
const MAIL_FOR: Partial<Record<Note["kind"], MailKind>> = { review: "reviews", comment: "reviews", reply: "replies", answer: "replies", remix: "remixes", milestone: "milestones", follow: "followers", release: "releases", update: "updates", errors: "errors" };
/** Decisions, awards and milestones always get an email. Everything else only when nothing of the same kind is waiting, so a busy game doesn't fill an inbox. */
async function email(to: string, note: Pick<Note, "kind" | "slug" | "by" | "n">, quiet: boolean) {
  const who = async () => (note.by && (await getDoc<User>(`users/${note.by}`))?.name) || "Someone";
  if (note.kind === "follow") {
    if (!quiet || !emailOn()) return;
    const by = await who();
    return alert(to, "followers", { subject: `${by} follows you`, lines: [`${by} follows you on ${SITE.name} and will hear about your next game.`], button: ["See their profile", `/u/${note.by}`] });
  }
  const say: Partial<Record<Note["kind"], (t: string, by: string) => [string, string, boolean?]>> = {
    approved: (t) => [`${t} is approved`, `${t} is public now, so anyone can play it. Share its page and ask someone to try it.`, true], changes: (t) => [`Changes needed for ${t}`, `A moderator asked for changes before ${t} can go public. Open the page to see what to change.`, true], rejected: (t) => [`${t} was turned down`, `A moderator turned down ${t}. Open the page to see why.`, true],
    day: (t) => [`${t} is game of the day`, `We picked ${t} as game of the day. On its page you'll find a banner for your game.`, true], month: (t) => [`${t} is game of the month`, `We picked ${t} as game of the month. On its page you'll find a banner for your game.`, true], featured: (t) => [`${t} is featured`, `We picked ${t} as a featured game. It now shows under Featured on the front page.`, true],
    review: (t, by) => [`New rating of ${t}`, `${by} rated ${t}. See what they think.`], comment: (t, by) => [`New comment on ${t}`, `${by} commented on ${t}.`], reply: (t, by) => [`${by} replied to you`, `${by} replied to your comment on ${t}.`], answer: (t, by) => [`${by} replied to your review`, `${by} replied to your review of ${t}.`], remix: (t, by) => [`${by} remixed your game`, `${by} remixed your game into ${t}.`],
    release: (t, by) => [`${by} published ${t}`, `${by} has a new game on ${SITE.name}: ${t}. Play it free in your browser.`], update: (t, by) => [`${t} has a new version`, `${by} updated ${t}, a game you saved. See what's new.`],
    errors: (t) => [`Players get an error in ${t}`, `The same error has hit several players of ${t}. Your stats show what it says, with a button that copies it for your AI.`, true],
    milestone: (t) => [`${(note.n ?? 0).toLocaleString("en-GB")} people have played ${t}`, `${t} has reached ${(note.n ?? 0).toLocaleString("en-GB")} players. See where they came from in your stats.`, true],
  };
  const words = say[note.kind], game = words && emailOn() ? await getGame(note.slug) : null;
  if (!words || !game) return;
  const [subject, line, always] = words(game.title, await who());
  if (always || quiet) await alert(to, mailFor(note.kind), { subject, lines: [line], button: note.kind === "errors" ? ["See the errors", `/games/${note.slug}/stats#errors`] : note.kind === "milestone" ? ["See your stats", `/games/${note.slug}/stats`] : ["Open the game's page", `/games/${note.slug}`] });
}
export async function markSeen(handle: string) {
  if (!(await unseenCount(handle))) return;
  await updateDoc<Note[]>(`notes/${handle}`, (all) => (all ?? []).map((n) => ({ ...n, seen: true })));
}
