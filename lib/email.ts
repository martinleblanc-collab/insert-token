// Emails, sent through Resend. Nothing is sent, and nothing about email shows on the site, until RESEND_API_KEY and EMAIL_FROM are set.
// Set EMAIL_FROM last, once Resend has verified the domain. Until then it refuses every email.
import "server-only";
import { after } from "next/server";
import type { User } from "./auth";
import { seal } from "./sealed";
import { SITE, siteUrl } from "./site";
import { getDoc, updateDoc } from "./store";

const KEY = process.env.RESEND_API_KEY, FROM = process.env.EMAIL_FROM;
const API = process.env.VERCEL ? "https://api.resend.com/emails" : process.env.RESEND_TEST ?? "https://api.resend.com/emails";
export const emailOn = () => !!KEY && !!FROM;
/** What people choose from in Settings. `why` ends every email of that kind. */
export const MAIL_KINDS = {
  messages: { group: "Messages and replies", label: "Someone sends me a private message", why: "you have messages turned on" },
  replies: { group: "Messages and replies", label: "Someone replies to my comment or review", why: "someone replied to you" },
  reviews: { group: "My games", label: "Someone rates or comments on my game", why: "it's about your game" },
  remixes: { group: "My games", label: "Someone remixes my game", why: "it's about your game" },
  milestones: { group: "My games", label: "My game reaches 10, 50, 100 or more players", why: "it's about your game" },
  status: { group: "My games", label: "My game is approved, needs changes, or wins an award", why: "it's about your game" },
  errors: { group: "My games", label: "Several players get the same error in my game", why: "it's about your game" },
  followers: { group: "My games", label: "Someone follows me", why: "someone followed you" },
  releases: { group: "What I follow", label: "A developer I follow publishes a game", why: "you follow this developer" },
  updates: { group: "What I follow", label: "A game I saved gets a new version", why: "you saved this game" },
  team: { group: "Moderation", label: "Something waits for the moderators", why: "you're on the team" },
} as const;
export type MailKind = keyof typeof MAIL_KINDS;
export const isMailKind = (k: unknown): k is MailKind => typeof k === "string" && Object.hasOwn(MAIL_KINDS, k);
/** There used to be one choice, "games", for everything about someone's games. Turning that off still counts. */
const OLD: MailKind[] = ["replies", "reviews", "remixes", "milestones", "status", "followers"];
export const wantsMail = (user: User, kind: MailKind) => !user.mailOff?.includes(kind) && !(OLD.includes(kind) && user.mailOff?.includes("games"));
/** The free plan sends 100 emails a day. Alerts stop before that, so codes and password resets get through. The alert is on the site either way. */
const ALERTS_A_DAY = Number(process.env.EMAIL_ALERTS_A_DAY) || 50;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export type Mail = { /** The last line, for emails where "you can ignore it" would be wrong. */ foot?: string; to: string; subject: string; lines: string[]; button?: [string, string]; /** Alerts can be turned off. Emails that someone asked for can't. */ off?: { handle: string; kind: MailKind }; /** For emails to people without an account: how to stop them, and why they come. */ stop?: { token: string; why: string }; /** Between the text and the button. The HTML must already be safe. */ extra?: { html: string; text: string } };

/** Counts one of today's emails. False, and nothing counted, when `max` are already sent. */
async function spend(max: number) {
  let free = false;
  await updateDoc<number>(`limits/alerts-${new Date().toISOString().slice(0, 10)}`, (n) => { free = (n ?? 0) < max; return (n ?? 0) + (free ? 1 : 0); }, { ttlDays: 2 });
  if (!free) console.warn(`email: ${max} sent today, so the rest waits`);
  return free;
}
async function send({ foot: own, to, subject, lines, button, off, stop: list, extra }: Mail): Promise<boolean> {
  const [label, path] = button ?? ["", ""], url = path.startsWith("http") ? path : siteUrl() + path;
  const token = list ? list.token : off && seal("mail-off", { h: off.handle, k: off.kind }, 60 * 24 * 365);
  const stop = token && `${siteUrl()}/email/unsubscribe?t=${token}`;
  const foot = own ?? (list ? `You get this because ${list.why}.` : off ? `You get this because ${MAIL_KINDS[off.kind].why}.` : `If you didn't ask for this, you can ignore it.`);
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#fcfaff;color:#0e022c;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.5"><div style="max-width:480px;margin:0 auto"><p style="font-weight:700;font-size:18px;margin:0 0 24px">${SITE.name}</p>${lines.map((l) => `<p style="margin:0 0 16px">${esc(l)}</p>`).join("")}${extra?.html ?? ""}${button ? `<p style="margin:24px 0"><a href="${esc(url)}" style="display:inline-block;padding:12px 20px;background:#6d40f6;color:#fcfaff;text-decoration:none;font-weight:600">${esc(label)}</a></p>` : ""}<p style="margin:32px 0 0;color:#5d5478;font-size:13px">${esc(foot)}${stop ? ` <a href="${esc(stop)}" style="color:#5d5478">${list ? "Stop this email" : "Turn off emails like this"}</a>${list ? "" : ` or <a href="${siteUrl()}/settings#email" style="color:#5d5478">choose your emails</a>`}.` : ""}</p></div></body></html>`;
  if (off && !(await spend(ALERTS_A_DAY))) return false;
  const post = () => fetch(API, {
    method: "POST", signal: AbortSignal.timeout(15_000), headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, text: `${lines.join("\n\n")}\n\n${extra ? `${extra.text}\n\n` : ""}${button ? `${label}: ${url}\n\n` : ""}${foot}${stop ? `\n${list ? "Stop this email" : "Turn off emails like this"}: ${stop}${list ? "" : `\nChoose your emails: ${siteUrl()}/settings#email`}` : ""}`, ...(stop ? { headers: { "List-Unsubscribe": `<${stop}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}) }),
  });
  let res = await post();
  // Resend takes a few emails a second.
  for (let i = 1; res.status === 429 && i < 4; i++) { await new Promise((r) => setTimeout(r, i * 1000)); res = await post(); }
  if (!res.ok) console.error("email", res.status, (await res.text()).slice(0, 300));
  return res.ok;
}
/** Sends now and waits. "full" means `max` emails already went out today. */
export async function sendCounted(m: Mail, max: number): Promise<"sent" | "full" | "failed"> {
  if (!emailOn() || !(await spend(max))) return "full";
  return (await send(m).catch((e) => { console.error("email", e); return false; })) ? "sent" : "failed";
}
let line: Promise<unknown> = Promise.resolve();
/** Sends once the page has answered, one email at a time. A failed email never breaks what someone was doing. */
export function mail(m: Mail) {
  if (!emailOn()) return;
  const job = () => (line = line.then(() => send(m)).catch((e) => console.error("email", e)));
  try { after(job); } catch { void job(); }
}
/** Sends now, and says whether it worked. For what someone is waiting for on the page. */
export const deliver = (m: Mail) => emailOn() ? send(m).catch((e) => { console.error("email", e); return false; }) : Promise.resolve(false);
/** An alert, if this member has a confirmed address and wants this kind. */
export async function alert(handle: string, kind: MailKind, m: Pick<Mail, "subject" | "lines" | "button">) {
  if (!emailOn()) return;
  const user = await getDoc<User>(`users/${handle}`);
  if (user?.email && !user.banned && wantsMail(user, kind)) mail({ ...m, to: user.email, off: { handle, kind } });
}

/** `weekly` also puts them on the list for the weekly email, once the address is confirmed. */
export const askToConfirm = (handle: string, email: string, weekly?: boolean) => mail({
  to: email, subject: `Confirm your email for ${SITE.name}`, lines: [`Press the button to use this address for your account, ${handle}. The link works for a day.`], button: ["Confirm my email", `/email/confirm?t=${seal("mail-confirm", { h: handle, e: email, ...(weekly ? { w: true } : {}) }, 60 * 24)}`],
});
/** Security news always gets sent, whatever someone chose in Settings. */
export const warnPassword = (user: User) => user.email && mail({
  to: user.email, subject: `Your password was ${user.password ? "changed" : "added"}`, lines: [`Someone ${user.password ? "changed the password of" : "added a password to"} your account, ${user.handle}. If that was you, you're all set.`, "If it wasn't you, choose a new password now. That signs out everyone else."], button: ["Choose a new password", "/recover"], foot: "We always send this when a password changes.",
});
export const sendReset = (user: User) => mail({
  to: user.email!, subject: `Choose a new password for ${SITE.name}`, lines: [`Someone asked for a new password for your account, ${user.handle}. The link works for an hour, and only once.`], button: ["Choose a new password", `/reset?t=${seal("mail-reset", { h: user.handle, s: user.session }, 60)}`],
});
