import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { getDoc, updateDoc, UserError } from "./store";

export type User = {
  handle: string;
  name: string;
  bio: string;
  link: string;
  created: number;
  /** Empty for people who only sign in with another site. */
  password: string;
  recovery: string;
  /** Goes up when the password changes, which signs out every other device. */
  session: number;
  admin?: boolean;
  /** Moderators handle reports, hide games and remove reviews. Everything else is for admins. */
  mod?: boolean;
  banned?: boolean;
  reviewed: string[];
  /** Games this person has commented on. */
  commented?: string[];
  avatar?: number;
  /** Shows "Open to building together" on the profile. */
  collab?: boolean;
  dmsOff?: boolean;
  /** Games this person saved, newest first. Only they can see the list. */
  saved?: string[];
  /** Developers this person follows, newest first. Only they can see the list. */
  following?: string[];
  /** The current key for this person's agents. A new one replaces it. */
  agentKey?: string;
  /** The username on X of the person this account was made for. Nobody can sign in to it. See lib/unclaimed.ts. */
  unclaimed?: string;
  /** A confirmed address, and one that waits to be confirmed. */
  email?: string;
  newEmail?: string;
  /** The kinds of emails this person turned off. */
  mailOff?: string[];
  /** Accounts on other sites that can sign in here, by site. */
  logins?: Record<string, { id: string; name: string }>;
};

export const isStaff = (u: User | null) => !!u && !!(u.admin || u.mod);

const COOKIE = "omp_session";
const DAYS = 60;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (process.env.VERCEL) throw new Error("SESSION_SECRET is not set.");
  return "local-development-only";
}
export const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export function same(a: string, b: string) {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}

const derive = (password: string, salt: string) =>
  new Promise<string>((ok, no) =>
    scrypt(password.normalize("NFKC"), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) =>
      e ? no(e) : ok(k.toString("base64url"))),
  );
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}:${await derive(password, salt)}`;
}
export async function checkPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  return same(await derive(password, salt), key);
}

export function newRecoveryCode() {
  const abc = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
  const chars = Array.from(randomBytes(20), (b) => abc[b % abc.length]).join("");
  return chars.match(/.{5}/g)!.join("-");
}
export const hashCode = (code: string) =>
  createHash("sha256").update(code.toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("base64url");

export async function startSession(user: Pick<User, "handle" | "session">) {
  const exp = Date.now() + DAYS * 864e5;
  const body = `${user.handle}.${user.session}.${exp}`;
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true, secure: !!process.env.VERCEL, sameSite: "lax", path: "/", expires: exp,
  });
}
export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [handle, session, exp, sig] = parts;
  if (!same(sig, sign(`${handle}.${session}.${exp}`)) || Number(exp) < Date.now()) return null;
  const user = await getDoc<User>(`users/${handle}`);
  return user && !user.banned && user.session === Number(session) ? user : null;
});

export async function requireUser(next: string): Promise<User> {
  return (await getUser()) ?? redirect(`/login?next=${encodeURIComponent(next)}`);
}

/** Allows `max` attempts per visitor (or per `who`) in the window. Addresses are stored only as a keyed hash. */
export async function limit(bucket: string, max: number, minutes: number, who?: string) {
  const ip = who ?? (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  await updateDoc<number[]>(`limits/${bucket}-${sign(`limit:${ip}`).slice(0, 24)}`, (cur) => {
    const recent = (cur ?? []).filter((t) => t > now - minutes * 60_000);
    if (recent.length >= max) throw new UserError(`Too many attempts. Wait ${minutes >= 60 ? "an hour" : `${minutes} minutes`} and try again.`);
    return [...recent, now];
  }, { ttlDays: 1 });
}
