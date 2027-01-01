import "server-only";
import { same, sign } from "./auth";

/** Packs small facts into a signed text that can't be changed, for links in emails and short-lived cookies. Anyone can read it, so no secrets. */
export function seal(kind: string, data: object, minutes: number) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + minutes * 60_000 })).toString("base64url");
  return `${body}.${sign(`${kind}:${body}`)}`;
}
/** Null when it was changed, made for something else, or too old. */
export function unseal<T>(kind: string, text: unknown): T | null {
  const [body, sig, extra] = String(text ?? "").split(".");
  if (!body || !sig || extra !== undefined || !same(sig, sign(`${kind}:${body}`))) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp: number };
  return data.exp > Date.now() ? data : null;
}
