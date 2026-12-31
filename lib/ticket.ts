// One-time publishing codes. A member copies a snippet with a code in it, and their agent publishes one game with it.
// The code can't do anything else, stops working after a day, and dies when the password changes.
// A code made for a game that already exists (`g`) can only send images and video for that game, any number of times.
import "server-only";
import { randomUUID } from "node:crypto";
import { same, sign, type User } from "./auth";
import { deleteDoc, getDoc, updateDoc, UserError } from "./store";

const HOURS = 24;
type Ticket = { id: string; h: string; s: number; exp: number; g?: string };

export function newTicket(user: Pick<User, "handle" | "session">, game?: string) {
  const ticket: Ticket = { id: randomUUID(), h: user.handle, s: user.session, exp: Date.now() + HOURS * 3_600_000, ...(game ? { g: game } : {}) };
  const body = Buffer.from(JSON.stringify(ticket)).toString("base64url");
  return `${body}.${sign(`ticket:${body}`)}`;
}

function read(code: string): Ticket | null {
  const [body, sig, extra] = code.split(".");
  if (!body || !sig || extra !== undefined || !same(sig, sign(`ticket:${body}`))) return null;
  const t = JSON.parse(Buffer.from(body, "base64url").toString()) as Ticket;
  return t.exp > Date.now() ? t : null;
}

/** Runs fn as the member who copied the code. The code is only spent if fn succeeds, so an agent can fix a mistake and try again. */
export async function withTicket<T>(code: string, fn: (user: User) => Promise<T>): Promise<T> {
  const spent = new UserError("This publishing code has been used or is too old. Copy a new snippet from the submit page.");
  const t = read(code);
  if (t?.g) throw new UserError("This code only sends images and video. Copy a new snippet from the submit page to publish a game.");
  const user = t && (await getDoc<User>(`users/${t.h}`));
  if (!t || !user || user.banned || user.session !== t.s) throw spent;
  await updateDoc<number>(`used/${t.id}`, (at) => { if (at) throw spent; return Date.now(); }, { ttlDays: 2 });
  try {
    return await fn(user);
  } catch (e) {
    await deleteDoc(`used/${t.id}`);
    throw e;
  }
}

/** The member and the game a media code belongs to. */
export async function readMediaTicket(code: string) {
  const t = read(code);
  const user = t?.g ? await getDoc<User>(`users/${t.h}`) : null;
  if (!t?.g || !user || user.banned || user.session !== t.s) throw new UserError("This media code is wrong or too old. Copy a new one from the Edit page of the game.");
  return { user, slug: t.g };
}
