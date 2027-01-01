import { after } from "next/server";
import { teamSaw } from "@/lib/team";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteComment, deleteReview } from "@/app/actions";
import { approveReview, closeReport, decideSkill, deletePost, removeModerator, removePick, setFeatured, setHidden } from "@/app/staff-actions";
import { Cover } from "@/components/cover";
import { Pages } from "@/components/pages";
import { PlayButton } from "@/components/play";
import { DecideForm } from "@/components/decide";
import { ClaimForm, CloseAccountForm, ModeratorForm, PickForm, PostForm } from "@/components/forms";
import { isStaff, requireUser } from "@/lib/auth";
import { allGames, getAllReviews, getComments, getPlayers, getPlays, getReviews, loved, loves, percent, type Report } from "@/lib/games";
import { getHeld, WHY } from "@/lib/fair";
import { getPicks, pickLabel, today } from "@/lib/picks";
import type { Post } from "@/lib/posts";
import { gamesToReview, getDecisions } from "@/lib/queue";
import { ago, hostOf, when } from "@/lib/site";
import { allSkills } from "@/lib/skills";
import { getDoc } from "@/lib/store";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const Act = ({ act, label, ...rest }: { act: (form: FormData) => Promise<void>; label: string; slug?: string; id?: string; on?: string }) => (
  <form action={act}>{Object.entries(rest).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<button className="link">{label}</button></form>
);

export default async function Admin({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser("/admin");
  if (!isStaff(user)) return <div className="wrap page slim"><ClaimForm /></div>;
  const [games, plays, reports, posts, { edit }, picks, team] = await Promise.all([allGames(), getPlays(), getDoc<Report[]>("reports"), getDoc<Post[]>("posts"), searchParams, getPicks(), getDoc<string[]>("team")]);
  after(teamSaw);
  const editing = posts?.find((p) => `${p.kind}:${p.slug}` === edit);
  const open = await Promise.all((reports ?? []).map(async (r) => ({ ...r, game: games.find((g) => g.slug === r.slug), text: r.review ? (await getReviews(r.slug)).find((x) => x.handle === r.review) : undefined, said: r.comment ? (await getComments(r.slug)).find((x) => x.id === r.comment && !x.gone) : undefined })));
  const waiting = (await allSkills()).filter((s) => !s.live);
  const players = await getPlayers();
  const held = (await Promise.all((await getHeld()).filter((h) => !h.ok).map(async (h) => ({ ...h, game: games.find((g) => g.slug === h.slug), review: (await getAllReviews(h.slug)).find((r) => r.handle === h.handle) })))).filter((h) => h.game && h.review);
  const [fresh, decisions] = await Promise.all([gamesToReview(), getDecisions()]);
  const sent = games.filter((g) => g.review && g.review.state !== "waiting");
  const todo = fresh.length + held.length + open.length + waiting.length;
  const day = today();
  const upcoming = (["month", "day"] as const).flatMap((kind) => Object.entries(picks[kind])
    .filter(([k]) => k >= day.slice(0, k.length)).sort(([a], [b]) => a.localeCompare(b)).map(([when, p]) => ({ kind, when, ...p })));
  return (
    <div className="wrap page">
      <h1>{user.admin ? "Admin" : "Moderation"}</h1>
      {!user.admin && <p className="lead">You review new games, ratings, skills and reports, and can hide games. Admins do the rest.</p>}
      {user.admin && <div className="row"><Link className="btn" href="/admin/stats">How the site is doing</Link><Link className="btn btn-secondary" href="/admin/from-x">Add a game from X</Link></div>}
      <Pages label="Admin" start={editing ? "write" : undefined} pages={[
        { id: "waiting", name: `Waiting (${todo})`, body: <>
      {!todo && <p className="muted">Nothing is waiting for you.</p>}
      {(fresh.length > 0 || sent.length > 0) && <section>
        <h2>New games</h2>
        {!fresh.length && <p className="muted">No games are waiting.</p>}
        <ul className="reviews">{fresh.map((g) => (
          <li key={g.slug} className="to-review">
            <Link href={`/games/${g.slug}`} tabIndex={-1} aria-hidden="true"><Cover game={g} /></Link>
            <div>
              <h3><Link href={`/games/${g.slug}`}>{g.title}</Link></h3>
              <p>{g.tagline}</p>
              <p className="small">{g.genre} by <Link href={`/u/${g.maker}`}>{g.makerName}</Link>, sent {ago(g.review!.at)}{g.kind === "link" && `, plays on ${hostOf(g.url)}`}{g.review!.note && `. Earlier message: ${g.review!.note}`}</p>
              <div className="row"><PlayButton game={g} className="btn btn-secondary btn-sm" /><Link className="btn btn-secondary btn-sm" href={`/games/${g.slug}`}>Open the page</Link></div>
              {g.maker === user.handle && !user.admin ? <p className="muted">This is your own game, so someone else on the team reviews it.</p> : <DecideForm slug={g.slug} />}
            </div>
          </li>
        ))}</ul>
        {sent.length > 0 && <p className="small">Sent back or turned down: {sent.map((g, n) => <span key={g.slug}>{n > 0 && ", "}<Link href={`/games/${g.slug}`}>{g.title}</Link></span>)}</p>}
      </section>}
      {held.length > 0 && <section>
        <h2>Ratings to check</h2>
        <p>These don&apos;t count until you approve them. People in the same home, school or office can share a network, so read the review before you decide.</p>
        <ul className="reviews">{held.map((h) => (
          <li key={h.slug + h.handle}>
            <p className="review-by"><Link href={`/u/${h.handle}`}>{h.review!.name}</Link> <span className="muted">{loves(h.review!) ? "loves" : "says needs work:"}</span> <Link href={`/games/${h.slug}`}>{h.game!.title}</Link> <span className="muted">{when(h.at)}</span></p>
            {h.review!.text && <blockquote className="reply pre">{h.review!.text}</blockquote>}
            <p className="muted">{WHY[h.why]}</p>
            <div className="row small">
              <form action={approveReview}><input type="hidden" name="slug" value={h.slug} /><input type="hidden" name="handle" value={h.handle} /><button className="link">Approve</button></form>
              <form action={deleteReview}><input type="hidden" name="slug" value={h.slug} /><input type="hidden" name="handle" value={h.handle} /><button className="link">Delete review</button></form>
            </div>
          </li>
        ))}</ul>
      </section>}
      {open.length > 0 && <section>
        <h2>Reports</h2>
        <ul className="reviews">{open.map((r) => (
          <li key={r.id}>
            <p className="review-by">{r.dm ? <Link href={`/u/${r.dm.about}`}>Messages from {r.dm.about}</Link> : <Link href={`/games/${r.slug}`}>{r.game?.title ?? r.slug}</Link>} <span className="muted">{r.dm ? `reported by ${r.dm.by}` : r.review ? `review by ${r.review}` : r.comment ? (r.said ? `comment by ${r.said.handle}` : "a deleted comment") : `game by ${r.game?.maker ?? "a deleted account"}`}, {when(r.at)}</span></p>
            <p className="pre">{r.reason}</p>
            {r.dm && <blockquote className="reply pre">{r.dm.lines.join("\n")}</blockquote>}
            {r.text && <blockquote className="reply pre">{r.text.text || `${loves(r.text) ? "Love it" : "Needs work"}, no text`}</blockquote>}
            {r.said && <blockquote className="reply pre">{r.said.text}</blockquote>}
            <div className="row small">
              {r.said && <form action={deleteComment}><input type="hidden" name="slug" value={r.slug} /><input type="hidden" name="id" value={r.said.id} /><button className="link">Delete comment</button></form>}
              {r.text ? <form action={deleteReview}><input type="hidden" name="slug" value={r.slug} /><input type="hidden" name="handle" value={r.review} /><button className="link">Delete review</button></form>
                : r.game && !r.game.hidden && !r.review && !r.comment && <Act act={setHidden} slug={r.slug} on="1" label="Hide game" />}
              <Act act={closeReport} id={r.id} label="Close report" />
            </div>
          </li>
        ))}</ul>
      </section>}
      {waiting.length > 0 && <section className="narrow">
        <h2>Skills to review</h2>
        <p>Read the whole text. Don&apos;t publish one that tells an AI to leak data, run hidden commands or fetch things from unknown sites.</p>
        <ul className="reviews">{waiting.map((s) => (
          <li key={s.slug}><p className="review-by"><strong>{s.title}</strong> <span className="muted">by {s.by}, {when(s.created)}</span></p><p>{s.summary}</p><pre className="code">{s.body}</pre>
            <div className="row small"><Act act={decideSkill} slug={s.slug} on="1" label="Publish skill" /><Act act={decideSkill} slug={s.slug} on="" label="Delete skill" /></div></li>
        ))}</ul>
      </section>}
        </> },
        { id: "games", name: "Games", body: <section>
        <h2>All games</h2>
        {user.admin && <p>Featured games take turns as game of the day when you haven&apos;t picked one. The developer gets a notification when you feature their game.</p>}
        <div className="scroll"><table>
          <thead><tr><th>Game</th><th>Maker</th><th>Love it</th><th>Plays</th><th>People</th><th>Actions</th></tr></thead>
          <tbody>{[...games].sort((a, b) => b.created - a.created).map((g) => (
            <tr key={g.slug}><td><Link href={`/games/${g.slug}`}>{g.title}</Link>{g.review ? ` (${{ waiting: "under review", changes: "changes needed", rejected: "turned down" }[g.review.state]})` : g.hidden && " (hidden)"}</td><td>{g.maker}</td><td>{g.ratingCount ? `${percent(loved(g))} (${g.ratingCount})` : "None"}</td><td>{plays[g.slug] ?? 0}</td><td>{players[g.slug] ?? 0}</td>
              <td><div className="row small">{!g.review && <form action={setHidden}><input type="hidden" name="slug" value={g.slug} /><input type="hidden" name="on" value={g.hidden ? "" : "1"} /><button className="link">{g.hidden ? "Show" : "Hide"}</button></form>}{user.admin && !g.review && <form action={setFeatured}><input type="hidden" name="slug" value={g.slug} /><input type="hidden" name="on" value={g.featured ? "" : "1"} /><button className="link">{g.featured ? "Stop featuring" : "Feature"}</button></form>}{user.admin && <Link href={`/games/${g.slug}/edit`}>Edit</Link>}</div></td></tr>
          ))}</tbody>
        </table></div>
      </section> },
        ...(user.admin ? [{ id: "picks", name: "Picks", body: <section className="narrow">
        <h2>Game of the day and month</h2>
        <p>Without a pick for today, the featured games take turns as game of the day. A new day starts at midnight in Copenhagen.</p>
        <PickForm day={day} games={games.filter((g) => !g.hidden).sort((a, b) => a.title.localeCompare(b.title)).map(({ slug, title, maker }) => ({ slug, title, maker }))} />
        {upcoming.length > 0 && <ul className="reviews">{upcoming.map((p) => (
          <li key={p.kind + p.when}><p className="review-by"><strong>{games.find((g) => g.slug === p.slug)?.title ?? "Deleted game"}</strong> <span className="muted">game of the {p.kind}, {pickLabel(p.when)}</span></p>{p.note && <p>{p.note}</p>}
            <form action={removePick} className="small"><input type="hidden" name="kind" value={p.kind} /><input type="hidden" name="when" value={p.when} /><button className="link">Remove</button></form></li>
        ))}</ul>}
      </section> },
        { id: "write", name: "Posts", body: <section className="narrow">
        <h2>{editing ? `Edit ${editing.title}` : "Write a post or guide"}</h2>
        <PostForm key={edit ?? "new"} post={editing} />
        {posts && posts.length > 0 && <><h3>Published here</h3><ul className="reviews">{posts.map((p) => (
          <li key={p.kind + p.slug}><p className="review-by"><Link href={`/${p.kind === "guide" ? "guides" : "blog"}/${p.slug}`}>{p.title}</Link></p><div className="row small"><Link href={`/admin?edit=${p.kind}:${p.slug}#write`}>Edit</Link><form action={deletePost}><input type="hidden" name="slug" value={p.slug} /><input type="hidden" name="kind" value={p.kind} /><button className="link">Delete</button></form></div></li>
        ))}</ul></>}
      </section> },
        { id: "people", name: "People", body: <>
      <section className="narrow">
        <h2>Moderators</h2>
        <p>They review new games, ratings and skills, handle reports and can hide games. They can&apos;t review their own games, feature or pick games, write posts, edit games or close accounts.</p>
        <ModeratorForm />
        {!!team?.length && <ul className="reviews">{team.map((h) => (
          <li key={h}><p className="review-by"><Link href={`/u/${h}`}>{h}</Link></p><form action={removeModerator} className="small"><input type="hidden" name="handle" value={h} /><button className="link">Remove as moderator</button></form></li>
        ))}</ul>}
      </section>
      <section className="narrow">
        <h2>Close an account</h2>
        <p>Signs the person out for good, hides their games and removes their reviews and comments.</p>
        <CloseAccountForm />
      </section>
        </> }] : []),
        { id: "decisions", name: "Log", body: <section className="narrow">
        <h2>Latest decisions</h2>
        {!decisions.length && <p className="muted">Nothing yet.</p>}
        <ul className="log">{decisions.slice(0, 30).map((d) => <li key={d.at + d.by}><Link href={`/u/${d.by}`}>{d.by}</Link> {d.what} {d.slug ? <Link href={`/games/${d.slug}`}>{d.title}</Link> : d.title} <span className="muted">{ago(d.at)}</span></li>)}</ul>
      </section> },
      ]} />
    </div>
  );
}
