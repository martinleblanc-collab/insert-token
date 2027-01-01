// The weekly email with the best new games. Only people who asked for it get it, with or without an account.
// A schedule (see vercel.json) runs every afternoon. Fridays start a new one, and the days after finish it when the list is long.
import "server-only";
import { sign } from "./auth";
import { emailOn, mail, sendCounted, type Mail } from "./email";
import { getHeat, getPlays, publicGames, score, type Game } from "./games";
import { today } from "./picks";
import { seal } from "./sealed";
import { mediaUrl, siteUrl } from "./site";
import { getDoc, updateDoc } from "./store";

type Person = { email: string; at: number; /** The last one they got. */ last?: string };
type People = Record<string, Person>;
type Issue = { id: string; at: number; fresh: string[]; updated: string[] };
const PEOPLE = "weekly/people", ISSUE = "weekly/issue";
/** Of the 100 emails a day on the free plan. The rest is for alerts and password resets. */
const A_DAY = Number(process.env.EMAIL_WEEKLY_A_DAY) || 60;
const DAY = 864e5;

/* ---------- The list ---------- */

const idOf = (email: string) => sign(`weekly:${email.toLowerCase()}`).slice(0, 24);
export const getsWeekly = async (email: string) => !!(await getDoc<People>(PEOPLE))?.[idOf(email)];
export const joinWeekly = (email: string) => updateDoc<People>(PEOPLE, (p) => ({ ...p, [idOf(email)]: p?.[idOf(email)] ?? { email, at: Date.now() } }));
export async function leaveWeekly(email: string) { await leaveById(idOf(email)); }
export async function leaveById(id: string) {
  if ((await getDoc<People>(PEOPLE))?.[id]) await updateDoc<People>(PEOPLE, (p) => { const rest = { ...p }; delete rest[id]; return rest; });
}
export const askToJoin = (email: string) => mail({
  to: email, subject: "Confirm your weekly games email", lines: ["Press the button to get the best new games made with AI, every Friday. The link works for a week."], button: ["Send me the games", `/weekly/confirm?t=${seal("weekly-join", { e: email }, 60 * 24 * 7)}`],
});

/* ---------- What's in it ---------- */

/** New games from the last seven days, best first, and games with a new version. */
export async function pickWeek(): Promise<{ fresh: Game[]; updated: Game[] }> {
  const [games, plays, heat] = await Promise.all([publicGames(), getPlays(), getHeat()]), since = Date.now() - 7 * DAY;
  const best = (a: Game, b: Game) => score(b) - score(a) || (heat[b.slug] ?? 0) - (heat[a.slug] ?? 0) || (plays[b.slug] ?? 0) - (plays[a.slug] ?? 0) || b.created - a.created;
  return { fresh: games.filter((g) => g.created > since).sort(best).slice(0, 5), updated: games.filter((g) => g.created <= since && g.updated > since).sort(best).slice(0, 3) };
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
function compose(fresh: Game[], updated: Game[]): Pick<Mail, "subject" | "lines" | "button" | "extra"> {
  const href = (g: Game) => `${siteUrl()}/games/${g.slug}`, first = (fresh[0] ?? updated[0]).title, n = fresh.length + updated.length;
  const block = (g: Game) => {
    const src = g.cover ? `/c/${g.slug}/${g.cover}` : g.shots?.length ? mediaUrl("s", g.slug, g.shots[0]) : "";
    return `<div style="margin:0 0 28px">${src ? `<a href="${esc(href(g))}"><img src="${esc(siteUrl() + src)}?w=960" alt="" width="480" style="display:block;width:100%;height:auto;margin:0 0 12px;border:0"></a>` : ""}<p style="margin:0 0 4px;font-size:18px;font-weight:700"><a href="${esc(href(g))}" style="color:#0e022c;text-decoration:none">${esc(g.title)}</a></p><p style="margin:0 0 4px">${esc(g.tagline)}</p><p style="margin:0;color:#5d5478;font-size:13px">${esc(g.genre)}, by ${esc(g.makerName)}. <a href="${esc(href(g))}" style="color:#6d40f6">Play it</a></p></div>`;
  };
  const part = (title: string, list: Game[]) => (list.length ? `<p style="margin:32px 0 16px;font-weight:700">${title}</p>${list.map(block).join("")}` : "");
  const words = (title: string, list: Game[]) => (list.length ? `${title}\n\n${list.map((g) => `${g.title}\n${g.tagline}\n${g.genre}, by ${g.makerName}\n${href(g)}`).join("\n\n")}` : "");
  return {
    subject: n > 1 ? `${first} and ${n - 1} more to play this weekend` : `${first}: play it this weekend`,
    lines: ["Here's what's new this week. Everything is free and plays in your browser."], button: ["See all games", "/games?sort=new"],
    extra: { html: part("New games", fresh) + part("New versions", updated), text: [words("NEW GAMES", fresh), words("NEW VERSIONS", updated)].filter(Boolean).join("\n\n") },
  };
}

/* ---------- Sending ---------- */

const off = (id: string) => ({ token: seal("weekly-off", { i: id }, 60 * 24 * 365), why: "you asked for the weekly games email" });

/** One copy of this week's email, so an admin can see it in their inbox. */
export async function sendSample(email: string) {
  const { fresh, updated } = await pickWeek();
  if (!fresh.length && !updated.length) return "nothing";
  return sendCounted({ ...compose(fresh, updated), to: email, stop: off(idOf(email)) }, 100);
}

export async function runWeekly() {
  if (!emailOn()) return "Emails are off";
  const day = today(), friday = new Date(`${day}T12:00:00Z`).getUTCDay() === 5;
  let issue = await getDoc<Issue>(ISSUE);
  if (friday && issue?.id !== day) {
    const { fresh, updated } = await pickWeek();
    // A week without anything new gets no email.
    if (!fresh.length && !updated.length) return "Nothing new this week";
    issue = await updateDoc<Issue>(ISSUE, (cur) => (cur?.id === day ? cur : { id: day, at: Date.now(), fresh: fresh.map((g) => g.slug), updated: updated.map((g) => g.slug) }));
  }
  if (!issue || Date.now() - issue.at > 6 * DAY) return "Nothing to send";
  const now = issue, games = await publicGames(), find = (list: string[]) => list.flatMap((s) => games.find((g) => g.slug === s) ?? []);
  const fresh = find(now.fresh), updated = find(now.updated);
  if (!fresh.length && !updated.length) return "Nothing to send";
  const body = compose(fresh, updated);
  let sent = 0;
  for (const [id, person] of Object.entries((await getDoc<People>(PEOPLE)) ?? {})) {
    if (person.last === now.id || person.at > now.at) continue;
    // Marked first, because a run can be delivered twice and nobody should get the same email twice.
    let mine = false;
    await updateDoc<People>(PEOPLE, (p) => { const x = p?.[id]; mine = !!x && x.last !== now.id; return mine ? { ...p, [id]: { ...x!, last: now.id } } : p ?? {}; });
    if (!mine) continue;
    const result = await sendCounted({ ...body, to: person.email, stop: off(id) }, A_DAY);
    if (result === "sent") sent++;
    // One address that doesn't work must not hold up the others.
    if (result !== "full") continue;
    // Today's share is used up. Tomorrow's run goes on from here.
    await updateDoc<People>(PEOPLE, (p) => (p?.[id] ? { ...p, [id]: { ...p[id], last: person.last } } : p ?? {}));
    break;
  }
  return `Sent ${sent}`;
}
