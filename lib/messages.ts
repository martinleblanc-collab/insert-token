// Private messages between two members. Each pair shares one thread document, and each member has an
// inbox document that lists their threads and unread counts.
import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { limit, type User } from "./auth";
import { alert } from "./email";
import { SITE } from "./site";
import { deleteDoc, getDoc, updateDoc, UserError } from "./store";

export type Message = { id: string; from: string; text: string; at: number };
export type Line = { with: string; name: string; last: string; mine: boolean; at: number; unread: number };
export type Inbox = { lines: Line[]; blocked: string[] };

const KEEP = 500;
const key = (a: string, b: string) => `dm/${[a, b].sort().join("~")}`;
const empty = (): Inbox => ({ lines: [], blocked: [] });
const editInbox = (handle: string, fn: (i: Inbox) => Inbox) => updateDoc<Inbox>(`inbox/${handle}`, (i) => fn(i ?? empty()));

export const validHandle = (h: string) => /^[a-z0-9_]{3,20}$/.test(h);
export const getInbox = cache(async (handle: string) => (await getDoc<Inbox>(`inbox/${handle}`)) ?? empty());
export const getThread = async (a: string, b: string) => (await getDoc<Message[]>(key(a, b))) ?? [];
export const unreadCount = async (handle: string) => (await getInbox(handle)).lines.reduce((n, l) => n + l.unread, 0);

/** Null when `from` may write to `to`, otherwise the reason. Being blocked reads the same as messages being off. */
export async function whyNot(from: User, to: User | null) {
  if (!to || to.banned) return "This account no longer exists.";
  if (to.handle === from.handle) return "You can't message yourself.";
  if ((await getInbox(from.handle)).blocked.includes(to.handle)) return `You blocked ${to.name}. Unblock them to write.`;
  if (to.dmsOff || (await getInbox(to.handle)).blocked.includes(from.handle)) return `${to.name} isn't taking messages.`;
  return null;
}

export async function sendMessage(from: User, handle: string, text: string) {
  const to = validHandle(handle) ? await getDoc<User>(`users/${handle}`) : null;
  const problem = await whyNot(from, to);
  if (problem || !to) throw new UserError(problem ?? "This account no longer exists.");
  await limit("dm", 60, 60, from.handle);
  // Writing to many strangers is what spam looks like, so new threads have their own, lower limit.
  if (!(await getThread(from.handle, to.handle)).length) await limit("dm-new", 10, 60, from.handle);
  const message: Message = { id: randomUUID(), from: from.handle, text, at: Date.now() };
  await updateDoc<Message[]>(key(from.handle, to.handle), (all) => [...(all ?? []), message].slice(-KEEP));
  const put = (me: string, other: User, mine: boolean) =>
    editInbox(me, (i) => {
      const old = i.lines.find((l) => l.with === other.handle);
      const line: Line = { with: other.handle, name: other.name, last: text.slice(0, 120), mine, at: message.at, unread: mine ? 0 : (old?.unread ?? 0) + 1 };
      return { ...i, lines: [line, ...i.lines.filter((l) => l !== old)].slice(0, 300) };
    });
  // One email when something is waiting, not one per message. The next comes after they've read what's there.
  const quiet = !(await getDoc<Inbox>(`inbox/${to.handle}`))?.lines.some((l) => l.unread);
  await Promise.all([put(from.handle, to, true), put(to.handle, from, false)]);
  if (quiet) await alert(to.handle, "messages", { subject: `${from.name} sent you a message`, lines: [`${from.name} (@${from.handle}) wrote to you on ${SITE.name}.`], button: ["Read the message", `/messages/${from.handle}`] });
}

export async function markRead(me: string, other: string) {
  if (!(await getInbox(me)).lines.some((l) => l.with === other && l.unread)) return;
  await editInbox(me, (i) => ({ ...i, lines: i.lines.map((l) => (l.with === other ? { ...l, unread: 0 } : l)) }));
}
export const setBlocked = (me: string, other: string, on: boolean) =>
  editInbox(me, (i) => ({ ...i, blocked: [...i.blocked.filter((h) => h !== other), ...(on ? [other] : [])] }));

/** Used when an account is deleted: removes the member's threads for both sides. */
export async function eraseMessages(me: string) {
  for (const { with: other } of (await getInbox(me)).lines) {
    await deleteDoc(key(me, other));
    if (await getDoc(`inbox/${other}`)) await editInbox(other, (i) => ({ ...i, lines: i.lines.filter((l) => l.with !== me) }));
  }
  await deleteDoc(`inbox/${me}`);
}
