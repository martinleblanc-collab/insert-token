// Notifications. Each member has one document with their latest ones.
// They hold no text from reviews or comments, so something a moderator removes doesn't live on here.
import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { getInbox } from "./messages";
import type { Held } from "./fair";
import { isUnclaimed } from "./site";
import { getDoc, updateDoc } from "./store";

export type Note = {
  id: string; at: number; seen?: boolean;
  kind: "review" | "comment" | "reply" | "answer" | "remix" | "day" | "month" | "featured" | "approved" | "changes" | "rejected" | "skill";
  /** The game it's about. For a remix, the new game. For a skill, the skill. */
  slug: string;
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
    await updateDoc<Note[]>(`notes/${to}`, (all) => {
      // Five comments in a row from one person is one notification.
      const rest = (all ?? []).filter((n) => n.seen || n.kind !== note.kind || n.slug !== note.slug || n.by !== note.by);
      return [{ ...note, id: randomUUID(), at: Date.now() }, ...rest].slice(0, KEEP);
    });
  } catch (e) {
    console.error("notify", e);
  }
}
export async function markSeen(handle: string) {
  if (!(await unseenCount(handle))) return;
  await updateDoc<Note[]>(`notes/${handle}`, (all) => (all ?? []).map((n) => ({ ...n, seen: true })));
}
