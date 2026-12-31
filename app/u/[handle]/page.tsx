import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Grid, Stars } from "@/components/bits";
import { getUser, type User } from "@/lib/auth";
import { allGames, getPlays, getReviews, makerStats } from "@/lib/games";
import { validHandle } from "@/lib/messages";
import { getPicks, pastPicks } from "@/lib/picks";
import { NOINDEX, pageMeta } from "@/lib/seo";
import { when } from "@/lib/site";
import { getDoc } from "@/lib/store";

type Props = { params: Promise<{ handle: string }> };
const load = async (props: Props) => {
  const { handle } = await props.params;
  const user = validHandle(handle) ? await getDoc<User>(`users/${handle}`) : null;
  return user && !user.banned ? user : null;
};
export async function generateMetadata(props: Props): Promise<Metadata> {
  const u = await load(props);
  if (!u) return { title: "Profile not found" };
  const games = (await allGames()).filter((g) => g.maker === u.handle && !g.hidden);
  const some = `${games.slice(0, 3).map((g) => g.title).join(", ")}${games.length > 3 ? " and more" : ""}`;
  // Profiles without a game stay out of search engines, so nobody makes an account only to be found there.
  return { ...pageMeta({ title: `Games by ${u.name}`, description: games.length ? `Play ${some}, made with AI by ${u.name}. Free in your browser.` : `See the reviews by ${u.name}.`, path: `/u/${u.handle}` }), ...(games.length ? {} : { robots: NOINDEX }) };
}

export default async function Profile(props: Props) {
  const [u, me, all, plays, picks] = await Promise.all([load(props), getUser(), allGames(), getPlays(), getPicks()]);
  if (!u) notFound();
  const own = me?.handle === u.handle;
  const visible = all.filter((g) => g.maker === u.handle && !g.hidden);
  const games = all.filter((g) => g.maker === u.handle && (own || me?.admin || !g.hidden)).sort((a, b) => b.created - a.created);
  const stats = makerStats(visible, plays);
  const slugs = new Set(visible.map((g) => g.slug));
  const wins = [...pastPicks(picks, "day"), ...pastPicks(picks, "month")].filter((p) => slugs.has(p.slug)).length;
  const reviewed = (await Promise.all(u.reviewed.slice(-20).reverse().map(async (slug) => {
    const game = all.find((g) => g.slug === slug && !g.hidden);
    const review = game && (await getReviews(slug)).find((r) => r.handle === u.handle);
    return game && review ? { game, review } : null;
  }))).filter((x) => x !== null);
  const role = u.admin ? "Admin" : u.mod ? "Moderator" : null;
  const facts: [string, string][] = [
    ...(visible.length ? [["Games", String(stats.games)], ["Plays", stats.plays.toLocaleString("en-GB")], ["Average rating", stats.average ? stats.average.toFixed(1) : "None yet"]] as [string, string][] : []),
    ["Reviews written", String(u.reviewed.length)],
    ...(wins ? [["Games of the day or month", String(wins)] as [string, string]] : []),
  ];
  return (
    <div className="wrap page">
      <div className="profile">
        <Avatar user={u} size={112} />
        <div>
          <h1>{u.name}</h1>
          <p className="muted">{visible.length ? "Game maker" : "Player"}, @{u.handle}, joined {when(u.created)}</p>
          {u.bio && <p className="lead pre">{u.bio}</p>}
          {u.link && <p><a href={u.link} rel="noopener noreferrer nofollow ugc" target="_blank">{new URL(u.link).hostname}</a></p>}
          {role && <p><span className="badge">{role}</span></p>}
          {u.collab && <p><span className="badge">Open to building together</span></p>}
          <div className="row">
            {own ? <><Link className="btn btn-secondary" href="/settings">Edit profile</Link><Link className="btn btn-secondary" href="/messages">Messages</Link></>
              : !u.dmsOff && <Link className="btn" href={`/messages/${u.handle}`}>Message {u.name}</Link>}
          </div>
        </div>
      </div>
      <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {(games.length > 0 || own) && <section><h2>Games</h2>{games.length ? <Grid games={games} /> : <p>Nothing here yet. <Link href="/submit">Submit your first game</Link>.</p>}</section>}
      <section><h2>Reviews</h2>{reviewed.length ? <ul className="reviews">
        {reviewed.map(({ game, review }) => <li key={game.slug}><p className="review-by"><Link href={`/games/${game.slug}`}>{game.title}</Link> <Stars value={review.rating} /></p>{review.text && <p className="pre">{review.text}</p>}</li>)}
      </ul> : <p className="muted">No reviews yet.</p>}</section>
    </div>
  );
}
