// Signing in with a six-digit code by email. A code works for ten minutes, once, and for five tries.
import "server-only";
import { randomInt } from "node:crypto";
import { same, sign } from "./auth";
import { deliver } from "./email";
import { SITE } from "./site";
import { updateDoc } from "./store";

type Saved = { hash: string; tries: number; until: number };
const keyOf = (email: string) => `codes/${sign(`code:${email.toLowerCase()}`).slice(0, 32)}`;
const hashOf = (email: string, code: string) => sign(`code:${email.toLowerCase()}:${code}`);

/** False when the email couldn't be sent. */
export async function sendCode(email: string) {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  await updateDoc<Saved>(keyOf(email), () => ({ hash: hashOf(email, code), tries: 0, until: Date.now() + 600_000 }), { ttlDays: 1 });
  return deliver({ to: email, subject: `${code} is your ${SITE.name} code`, lines: [`Your code is ${code}`, "Type it where you asked for it. It works for ten minutes. We never ask you for it in a message or on the phone."] });
}
export async function checkCode(email: string, code: string) {
  let good = false;
  await updateDoc<Saved>(keyOf(email), (cur) => {
    const open = !!cur && cur.until > Date.now() && cur.tries < 5;
    good = open && same(cur.hash, hashOf(email, code));
    return { hash: cur?.hash ?? "", tries: (cur?.tries ?? 0) + 1, until: good ? 0 : cur?.until ?? 0 };
  }, { ttlDays: 1 });
  return good;
}
