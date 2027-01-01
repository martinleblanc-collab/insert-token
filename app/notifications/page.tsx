import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { requireUser, type User } from "@/lib/auth";
import { emailOn } from "@/lib/email";
import { allGames } from "@/lib/games";
import { getNotes, markSeen, type Note } from "@/lib/notes";
import { allSkills } from "@/lib/skills";
import { ago } from "@/lib/site";
import { getDoc } from "@/lib/store";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

const WHAT: Record<Note["kind"], (title: string) => string> = {
  review: (t) => `rated ${t}`, comment: (t) => `commented on ${t}`, reply: (t) => `replied to your comment on ${t}`, answer: (t) => `replied to your review of ${t}`,
  remix: (t) => `remixed your game into ${t}`, day: (t) => `${t} is game of the day. Get a banner for your game`, month: (t) => `${t} is game of the month. Get a banner for your game`, approved: (t) => `${t} is approved. Anyone can play it now`, changes: (t) => `A moderator asked for changes to ${t} before it can go public`, rejected: (t) => `${t} was turned down. Open it to see why`, featured: (t) => `We picked ${t} as a featured game. It now shows under Featured on the front page`, milestone: (t) => t, follow: () => "follows you", release: (t) => `published ${t}`, update: (t) => `released a new version of ${t}`, errors: (t) => `Several players got the same error in ${t}`, skill: (t) => `Your skill ${t} is now listed`,
};
const PLACE: Partial<Record<Note["kind"], string>> = { review: "#reviews", answer: "#reviews", comment: "#comments", reply: "#comments", day: "#banner", month: "#banner" };

export default async function Notifications() {
  const me = await requireUser("/notifications");
  const [notes, games, skills] = await Promise.all([getNotes(me.handle), allGames(), allSkills()]);
  // Closed accounts and deleted games drop out of the list.
  const people = new Map(await Promise.all([...new Set(notes.flatMap((n) => n.by ?? []))].map(async (h) => {
    const u = await getDoc<User>(`users/${h}`);
    return [h, u && !u.banned ? u.name : null] as const;
  })));
  const list = notes.flatMap((n) => {
    if (n.kind === "skill") return skills.filter((s) => s.slug === n.slug && s.live).map((s) => ({ ...n, name: "", href: `/skills/${s.slug}`, text: WHAT.skill(s.title) }));
    if (n.kind === "follow") { const name = people.get(n.by!); return name ? [{ ...n, name, href: `/u/${n.by}`, text: WHAT.follow("") }] : []; }
    const game = games.find((g) => g.slug === n.slug && (!g.hidden || g.maker === me.handle));
    const name = n.by ? people.get(n.by) : "";
    return game && name !== null && name !== undefined ? [{ ...n, name, href: n.kind === "milestone" || n.kind === "errors" ? `/games/${n.slug}/stats${n.kind === "errors" ? "#errors" : ""}` : `/games/${n.slug}${PLACE[n.kind] ?? ""}`, text: n.kind === "milestone" ? `${(n.n ?? 0).toLocaleString("en-GB")} people have played ${game.title}` : WHAT[n.kind](game.title) }] : [];
  });
  after(() => markSeen(me.handle));
  return (
    <div className="wrap page narrow">
      <h1>Notifications</h1>
      {emailOn() && (me.email ? <p><Link href="/settings#email">Choose which ones you also get by email</Link></p> : <p className="note">{me.newEmail ? <>Open the link we sent to {me.newEmail} to get these by email too.</> : <>Want these by email too? <Link href="/settings#email">Add your address</Link>.</>}</p>)}
      {list.length ? <ul className="threads">{list.map((n) => (
        <li key={n.id} className={n.seen ? undefined : "unread"}>
          <div>
            <Link href={n.href}>{n.name ? <>{n.name} <span>{n.text}</span></> : n.text}</Link>
            <p className="small">{n.dev && "The developer, "}{ago(n.at)}</p>
          </div>
          {!n.seen && <span className="badge badge-new">New</span>}
        </li>
      ))}</ul> : <p className="muted">Nothing yet. You&apos;ll hear about it here when someone reviews, comments on or remixes your game, replies to you or follows you, and when something you follow is new.</p>}
    </div>
  );
}
