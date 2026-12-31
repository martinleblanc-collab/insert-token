// A small OAuth 2.1 server, so AI apps can publish for a member without ever seeing their password.
// Everything the app holds is a signed, expiring string, so there is nothing to store except which
// one-time codes have been used. Changing a password raises user.session, which disconnects every app.
import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { isStaff, same, sign, type User } from "./auth";
import { getDoc, updateDoc, UserError } from "./store";

const MINUTE = 60_000, DAY = 86_400_000;
export const ACCESS_SECONDS = 3600;

type Kind = "client" | "code" | "access" | "refresh";
const seal = (kind: Kind, data: object) => {
  const body = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${body}.${sign(`oauth:${kind}:${body}`)}`;
};
function open<T>(kind: Kind, token: string): T | null {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined || !same(sig, sign(`oauth:${kind}:${body}`))) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp && data.exp < Date.now() ? null : data;
}

/** The address to give people and their AI apps. When SITE_URL is set it is always that one: every release also has an address of its own on vercel.app, and those ask for a Vercel login. */
export function originOf(h: Headers) {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  return `${h.get("x-forwarded-proto")?.split(",")[0] ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}
export const requestOrigin = async () => originOf(await headers());

const loopback = (u: URL) => u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
function goodRedirect(uri: unknown): uri is string {
  try {
    const u = new URL(String(uri));
    return !u.hash && !u.username && (u.protocol === "https:" || loopback(u));
  } catch { return false; }
}
/** Desktop apps listen on a random port, so the port is ignored for loopback addresses only. */
function matches(registered: string, given: string) {
  if (registered === given) return true;
  const a = new URL(registered), b = new URL(given);
  return loopback(a) && loopback(b) && a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search;
}

type Client = { name: string; redirects: string[] };
export function registerClient(body: Record<string, unknown>) {
  const redirects = body.redirect_uris;
  if (!Array.isArray(redirects) || !redirects.length || redirects.length > 5 || !redirects.every((r) => goodRedirect(r) && r.length < 400)) return null;
  const name = String(body.client_name ?? "An AI app").replace(/[^\p{L}\p{N} .,()'-]/gu, "").slice(0, 60) || "An AI app";
  return { client_id: seal("client", { name, redirects }), client_name: name, redirect_uris: redirects as string[] };
}

export type AuthRequest = { client_id: string; redirect_uri: string; code_challenge: string; state: string; app: string; host: string; resource: string };
export function readAuthRequest(q: Record<string, string | undefined>): AuthRequest | { problem: string } {
  const client = open<Client>("client", q.client_id ?? "");
  if (!client) return { problem: "This app isn't registered here. Remove the connection in your AI app and add it again." };
  if (!goodRedirect(q.redirect_uri) || !client.redirects.some((r) => matches(r, q.redirect_uri!))) return { problem: "The app sent a return address it didn't register, so we stopped." };
  if (q.response_type !== "code") return { problem: "The app asked for a kind of sign-in we don't support." };
  if (q.code_challenge_method !== "S256" || !/^[\w-]{43}$/.test(q.code_challenge ?? "")) return { problem: "The app didn't use a secure sign-in (PKCE with S256)." };
  return {
    client_id: q.client_id!, redirect_uri: q.redirect_uri, code_challenge: q.code_challenge!, state: q.state ?? "",
    app: client.name, host: new URL(q.redirect_uri).hostname, resource: q.resource ?? "",
  };
}
export function returnTo(r: AuthRequest, origin: string, params: Record<string, string>) {
  const u = new URL(r.redirect_uri);
  for (const [k, v] of Object.entries({ ...params, iss: origin, ...(r.state ? { state: r.state } : {}) })) u.searchParams.set(k, v);
  return u.href;
}
const idHash = (client: string) => createHash("sha256").update(client).digest("base64url").slice(0, 22);
export const approve = (r: AuthRequest, user: User, origin: string) =>
  returnTo(r, origin, {
    code: seal("code", {
      id: randomUUID(), h: user.handle, s: user.session, c: idHash(r.client_id), r: r.redirect_uri, p: r.code_challenge, ...(isStaff(user) ? { m: 1 as const } : {}), aud: origin, exp: Date.now() + 5 * MINUTE,
    }),
  });

/** `m` is set when a moderator or admin was told on the approval page that the app gets their tools too. */
type Grant = { m?: 1; id: string; h: string; s: number; c: string; aud: string; r?: string; p?: string };
const liveUser = async (g: Grant) => {
  const u = await getDoc<User>(`users/${g.h}`);
  return u && !u.banned && u.session === g.s ? u : null;
};
/** False when this code or refresh token was already used. */
async function useOnce(id: string, days: number) {
  try {
    await updateDoc<number>(`used/${id}`, (at) => { if (at) throw new UserError("used"); return Date.now(); }, { ttlDays: days });
    return true;
  } catch (e) {
    if (e instanceof UserError) return false;
    throw e;
  }
}
export async function exchange(form: URLSearchParams, origin: string) {
  const type = form.get("grant_type");
  let grant: Grant | null = null;
  if (type === "authorization_code") {
    grant = open<Grant>("code", form.get("code") ?? "");
    const challenge = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url");
    if (grant && (!same(challenge, grant.p!) || grant.r !== form.get("redirect_uri"))) grant = null;
  } else if (type === "refresh_token") grant = open<Grant>("refresh", form.get("refresh_token") ?? "");
  else return { error: "unsupported_grant_type" };
  if (!grant || grant.aud !== origin || grant.c !== idHash(form.get("client_id") ?? "") || !(await liveUser(grant))) return { error: "invalid_grant" };
  if (!(await useOnce(grant.id, type === "refresh_token" ? 90 : 1))) return { error: "invalid_grant" };
  const base = { h: grant.h, s: grant.s, c: grant.c, ...(grant.m ? { m: grant.m } : {}), aud: origin };
  return {
    access_token: seal("access", { ...base, id: randomUUID(), exp: Date.now() + ACCESS_SECONDS * 1000 }),
    token_type: "Bearer", expires_in: ACCESS_SECONDS, scope: "games",
    refresh_token: seal("refresh", { ...base, id: randomUUID(), exp: Date.now() + 90 * DAY }),
  };
}
export async function userFromToken(header: string | null, origin: string) {
  const token = /^Bearer (.+)$/i.exec(header ?? "")?.[1];
  const grant = token ? open<Grant>("access", token) : null;
  const user = grant && grant.aud === origin ? await liveUser(grant) : null;
  return user && { user, staff: !!grant?.m && isStaff(user) };
}

export const OPEN = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS", "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id" };
export const resourceInfo = (o: string) => ({ resource: `${o}/mcp`, resource_name: "Insert Token", authorization_servers: [o], scopes_supported: ["games"], bearer_methods_supported: ["header"] });
export const serverInfo = (o: string) => ({
  issuer: o, authorization_endpoint: `${o}/authorize`, token_endpoint: `${o}/token`, registration_endpoint: `${o}/register`,
  scopes_supported: ["games"], response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"], token_endpoint_auth_methods_supported: ["none"], authorization_response_iss_parameter_supported: true,
});
