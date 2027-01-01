// Emails, sent through Resend. Nothing is sent, and nothing about email shows on the site, until RESEND_API_KEY and EMAIL_FROM are set.
// Set EMAIL_FROM last, once Resend has verified the domain. Until then it refuses every email.
import "server-only";
import { after } from "next/server";
import type { User } from "./auth";
import { seal } from "./sealed";
import { SITE, siteUrl } from "./site";
import { getDoc } from "./store";

const KEY = process.env.RESEND_API_KEY, FROM = process.env.EMAIL_FROM;
const API = process.env.VERCEL ? "https://api.resend.com/emails" : process.env.RESEND_TEST ?? "https://api.resend.com/emails";
export const emailOn = () => !!KEY && !!FROM;
export const MAIL_KINDS = { messages: "Someone sends me a private message", games: "Something happens with my games, reviews or comments" } as const;
export type MailKind = keyof typeof MAIL_KINDS;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
type Mail = { to: string; subject: string; lines: string[]; button: [string, string]; /** Alerts can be turned off. Emails that someone asked for can't. */ off?: { handle: string; kind: MailKind } };

async function send({ to, subject, lines, button: [label, path], off }: Mail) {
  const url = path.startsWith("http") ? path : siteUrl() + path;
  const token = off && seal("mail-off", { h: off.handle, k: off.kind }, 60 * 24 * 365);
  const stop = token && `${siteUrl()}/email/unsubscribe?t=${token}`;
  const foot = off ? `You get this because you asked for emails from ${SITE.name}.` : `If you didn't ask for this, you can ignore it.`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#fcfaff;color:#0e022c;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.5"><div style="max-width:480px;margin:0 auto"><p style="font-weight:700;font-size:18px;margin:0 0 24px">${SITE.name}</p>${lines.map((l) => `<p style="margin:0 0 16px">${esc(l)}</p>`).join("")}<p style="margin:24px 0"><a href="${esc(url)}" style="display:inline-block;padding:12px 20px;background:#6d40f6;color:#fcfaff;text-decoration:none;font-weight:600">${esc(label)}</a></p><p style="margin:32px 0 0;color:#5d5478;font-size:13px">${esc(foot)}${stop ? ` <a href="${esc(stop)}" style="color:#5d5478">Turn these emails off</a>` : ""}</p></div></body></html>`;
  const res = await fetch(API, {
    method: "POST", signal: AbortSignal.timeout(15_000), headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, text: `${lines.join("\n\n")}\n\n${label}: ${url}\n\n${foot}${stop ? `\nTurn these emails off: ${stop}` : ""}`, ...(stop ? { headers: { "List-Unsubscribe": `<${stop}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}) }),
  });
  if (!res.ok) console.error("email", res.status, (await res.text()).slice(0, 300));
}
/** Sends once the page has answered. A failed email never breaks what someone was doing. */
export function mail(m: Mail) {
  if (!emailOn()) return;
  const job = () => send(m).catch((e) => console.error("email", e));
  try { after(job); } catch { void job(); }
}
/** An alert, if this member has a confirmed address and wants this kind. */
export async function alert(handle: string, kind: MailKind, m: Pick<Mail, "subject" | "lines" | "button">) {
  if (!emailOn()) return;
  const user = await getDoc<User>(`users/${handle}`);
  if (user?.email && !user.banned && !user.mailOff?.includes(kind)) mail({ ...m, to: user.email, off: { handle, kind } });
}

export const askToConfirm = (handle: string, email: string) => mail({
  to: email, subject: `Confirm your email for ${SITE.name}`, lines: [`Press the button to use this address for your account, ${handle}. The link works for a day.`], button: ["Confirm my email", `/email/confirm?t=${seal("mail-confirm", { h: handle, e: email }, 60 * 24)}`],
});
export const sendReset = (user: User) => mail({
  to: user.email!, subject: `Choose a new password for ${SITE.name}`, lines: [`Someone asked for a new password for your account, ${user.handle}. The link works for an hour, and only once.`], button: ["Choose a new password", `/reset?t=${seal("mail-reset", { h: user.handle, s: user.session }, 60)}`],
});
