// Signing in with an account from another site (OAuth 2.0 with PKCE). A site shows up once its keys are in the environment.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { siteUrl } from "./site";

export type Identity = { p: string; id: string; name: string; username?: string; /** Only when that site has checked it. */ email?: string };
type Json = Record<string, unknown>;
type Site = { name: string; authorize: string; token: string; me: string; scope: string; basic?: boolean; read: (me: Json, get: (url: string) => Promise<unknown>) => Identity | Promise<Identity> };

const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const SITES: Record<string, Site> = {
  x: {
    name: "X", authorize: "https://x.com/i/oauth2/authorize", token: "https://api.x.com/2/oauth2/token", me: "https://api.x.com/2/users/me", scope: "tweet.read users.read", basic: true,
    read: (me) => { const d = (me.data ?? {}) as Json; return { p: "x", id: str(d.id), name: str(d.name), username: str(d.username) }; },
  },
  google: {
    name: "Google", authorize: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", me: "https://openidconnect.googleapis.com/v1/userinfo", scope: "openid email profile",
    read: (me) => ({ p: "google", id: str(me.sub), name: str(me.name), ...(me.email_verified === true ? { email: str(me.email) } : {}) }),
  },
  github: {
    name: "GitHub", authorize: "https://github.com/login/oauth/authorize", token: "https://github.com/login/oauth/access_token", me: "https://api.github.com/user", scope: "read:user user:email",
    read: async (me, get) => {
      const list = await get("https://api.github.com/user/emails").catch(() => []) as { email: string; primary: boolean; verified: boolean }[];
      const email = Array.isArray(list) ? list.find((e) => e.primary && e.verified)?.email : undefined;
      return { p: "github", id: str(me.id), name: str(me.name) || str(me.login), username: str(me.login), ...(email ? { email } : {}) };
    },
  },
  discord: {
    name: "Discord", authorize: "https://discord.com/oauth2/authorize", token: "https://discord.com/api/oauth2/token", me: "https://discord.com/api/users/@me", scope: "identify email",
    read: (me) => ({ p: "discord", id: str(me.id), name: str(me.global_name) || str(me.username), username: str(me.username), ...(me.verified === true ? { email: str(me.email) } : {}) }),
  },
};
/** Only for tests on a developer's own computer. */
const FAKE = process.env.VERCEL ? "" : process.env.SOCIAL_TEST ?? "";

const keys = (p: string) => ({ id: process.env[`${p.toUpperCase()}_CLIENT_ID`]?.trim(), secret: process.env[`${p.toUpperCase()}_CLIENT_SECRET`]?.trim() });
export const isOn = (p: string) => Object.hasOwn(SITES, p) && !!keys(p).id && !!keys(p).secret;
export const loginSites = () => Object.keys(SITES).filter(isOn).map((p) => ({ p, name: SITES[p].name }));
export const loginName = (p: string) => SITES[p]?.name ?? p;
const back = (p: string) => `${siteUrl()}/auth/${p}/callback`;
export const random = () => randomBytes(32).toString("base64url");

export function startUrl(p: string, state: string, verifier: string) {
  const s = SITES[p];
  return `${FAKE ? `${FAKE}/${p}/authorize` : s.authorize}?${new URLSearchParams({
    response_type: "code", client_id: keys(p).id!, redirect_uri: back(p), scope: s.scope, state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", ...(p === "google" ? { prompt: "select_account" } : {}),
  })}`;
}
/** Trades the code for the person's id, name and, from some sites, email. Their access token is used once and never stored. */
export async function identify(p: string, code: string, verifier: string): Promise<Identity> {
  const s = SITES[p], { id, secret } = keys(p), signal = AbortSignal.timeout(15_000);
  const form = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: back(p), code_verifier: verifier, ...(s.basic ? {} : { client_id: id!, client_secret: secret! }) });
  const res = await fetch(FAKE ? `${FAKE}/${p}/token` : s.token, { method: "POST", body: form, signal, cache: "no-store", headers: { Accept: "application/json", ...(s.basic ? { Authorization: `Basic ${Buffer.from(`${encodeURIComponent(id!)}:${encodeURIComponent(secret!)}`).toString("base64")}` } : {}) } });
  const token = str(((await res.json().catch(() => ({}))) as Json).access_token);
  if (!res.ok || !token) throw new Error(`${p} token: ${res.status}`);
  const get = async (url: string) => {
    const r = await fetch(FAKE ? `${FAKE}/${p}${new URL(url).pathname}` : url, { signal, cache: "no-store", headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "User-Agent": "InsertToken" } });
    if (!r.ok) throw new Error(`${p} profile: ${r.status}`);
    return r.json() as Promise<unknown>;
  };
  const who = await s.read(await get(s.me) as Json, get);
  if (!who.id) throw new Error(`${p} profile has no id`);
  return { ...who, name: who.name.slice(0, 40) };
}
