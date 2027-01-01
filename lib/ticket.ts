// One-time publishing codes. A member copies a snippet with a code in it, and their agent publishes one game with it.
// The code can't do anything else, stops working after a day, and dies when the password changes.
// A code made for a game that already exists (`g`) can only change that game and send its images and video, any number of times.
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
  if (t?.g) throw new UserError("This code only changes a game that is already here. Copy a new snippet from the submit page to publish a game.");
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

/** Whose code or key this is, without spending it. */
export async function whoseCode(code: string): Promise<User> {
  if (isAgentKey(code)) return readAgentKey(code);
  const t = read(code), user = t && (await getDoc<User>(`users/${t.h}`));
  if (!t || !user || user.banned || user.session !== t.s || (await getDoc(`used/${t.id}`))) throw new UserError("This publishing code has been used or is too old. Copy a new one.");
  return user;
}

/** The member and the game a media code belongs to. */
export async function readMediaTicket(code: string) {
  const t = read(code);
  const user = t?.g ? await getDoc<User>(`users/${t.h}`) : null;
  if (!t?.g || !user || user.banned || user.session !== t.s) throw new UserError("This code is wrong or too old. Copy a new one from the Edit page of the game.");
  return { user, slug: t.g };
}

/* ---------- Personal keys ---------- */

const KEY = "itk_";
/** A lasting key for a person's agents. It can publish games and update that person's own games, nothing else.
    It stops working when they make a new one or change their password. */
export function agentKey(user: Pick<User, "handle" | "session">, id: string) {
  const body = Buffer.from(JSON.stringify({ h: user.handle, s: user.session, k: id })).toString("base64url");
  return `${KEY}${body}.${sign(`agent:${body}`)}`;
}
export const isAgentKey = (code: string) => code.startsWith(KEY);
export async function readAgentKey(code: string) {
  const bad = new UserError("This key is wrong or has been replaced. Make a new one under Settings on Insert Token.");
  const [body, sig, extra] = code.slice(KEY.length).split(".");
  if (!body || !sig || extra !== undefined || !same(sig, sign(`agent:${body}`))) throw bad;
  const t = JSON.parse(Buffer.from(body, "base64url").toString()) as { h: string; s: number; k: string };
  const user = await getDoc<User>(`users/${t.h}`);
  if (!user || user.banned || user.session !== t.s || !user.agentKey || user.agentKey !== t.k) throw bad;
  return user;
}
