import type { Metadata } from "next";
import Link from "next/link";
import { deleteComment, deletePost, deleteReview, moderate, removeModerator, removePick } from "@/app/actions";
import { setFeatured } from "@/app/staff-actions";
import { ClaimForm, ModeratorForm, PickForm, PostForm } from "@/components/forms";
import { isStaff, requireUser } from "@/lib/auth";
import { allGames, getComments, getPlays, getReviews, type Report } from "@/lib/games";
import { getPicks, pickLabel, today } from "@/lib/picks";
import type { Post } from "@/lib/posts";
import { when } from "@/lib/site";
import { allSkills } from "@/lib/skills";
import { getDoc } from "@/lib/store";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const Act = ({ act, label, ...rest }: { act: string; label: string; slug?: string; id?: string }) => (
  <form action={moderate}><input type="hidden" name="act" value={act} />{Object.entries(rest).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<button className="link">{label}</button></form>
);

export default async function Admin({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser("/admin");
  if (!isStaff(user)) return <div className="wrap page slim"><ClaimForm /></div>;
  const [games, plays, reports, posts, { edit }, picks, team] = await Promise.all([allGames(), getPlays(), getDoc<Report[]>("reports"), getDoc<Post[]>("posts"), searchParams, getPicks(), getDoc<string[]>("team")]);
  const editing = posts?.find((p) => `${p.kind}:${p.slug}` === edit);
  const open = await Promise.all((reports ?? []).map(async (r) => ({ ...r, game: games.find((g) => g.slug === r.slug), text: r.review ? (await getReviews(r.slug)).find((x) => x.handle === r.review) : undefined, said: r.comment ? (await getComments(r.slug)).find((x) => x.id === r.comment && !x.gone) : undefined })));
  const waiting = (await allSkills()).filter((s) => !s.live);
  const day = today();
  const upcoming = (["month", "day"] as const).flatMap((kind) => Object.entries(picks[kind])
    .filter(([k]) => k >= day.slice(0, k.length)).sort(([a], [b]) => a.localeCompare(b)).map(([when, p]) => ({ kind, when, ...p })));
  return (
    <div className="wrap page">
      <h1>{user.admin ? "Admin" : "Moderation"}</h1>
      {!user.admin && <p className="lead">You can hide games, remove reviews and comments, approve skills and close reports. Admins do the rest.</p>}
      {user.admin && <section className="narrow">
        <h2>Game of the day and month</h2>
        <p>Without a pick for today, the featured games below take turns as game of the day. A new day starts at midnight in Copenhagen.</p>
        <PickForm day={day} games={games.filter((g) => !g.hidden).sort((a, b) => a.title.localeCompare(b.title)).map(({ slug, title, maker }) => ({ slug, title, maker }))} />
        {upcoming.length > 0 && <ul className="reviews">{upcoming.map((p) => (
          <li key={p.kind + p.when}><p className="review-by"><strong>{games.find((g) => g.slug === p.slug)?.title ?? "Deleted game"}</strong> <span className="muted">game of the {p.kind}, {pickLabel(p.when)}</span></p>{p.note && <p>{p.note}</p>}
            <form action={removePick} className="small"><input type="hidden" name="kind" value={p.kind} /><input type="hidden" name="when" value={p.when} /><button className="link">Remove</button></form></li>
        ))}</ul>}
      </section>}
      <section>
        <h2>Reports</h2>
        {!open.length && <p>Nothing to look at.</p>}
        <ul className="reviews">{open.map((r) => (
          <li key={r.id}>
            <p className="review-by">{r.dm ? <Link href={`/u/${r.dm.about}`}>Messages from {r.dm.about}</Link> : <Link href={`/games/${r.slug}`}>{r.game?.title ?? r.slug}</Link>} <span className="muted">{r.dm ? `reported by ${r.dm.by}` : r.review ? `review by ${r.review}` : r.comment ? (r.said ? `comment by ${r.said.handle}` : "a deleted comment") : `game by ${r.game?.maker ?? "a deleted account"}`}, {when(r.at)}</span></p>
            <p className="pre">{r.reason}</p>
            {r.dm && <blockquote className="reply pre">{r.dm.lines.join("\n")}</blockquote>}
            {r.text && <blockquote className="reply pre">{r.text.text || `${r.text.rating} of 5, no text`}</blockquote>}
            {r.said && <blockquote className="reply pre">{r.said.text}</blockquote>}
            <div className="row small">
              {r.said && <form action={deleteComment}><input type="hidden" name="slug" value={r.slug} /><input type="hidden" name="id" value={r.said.id} /><button className="link">Delete comment</button></form>}
              {r.text ? <form action={deleteReview}><input type="hidden" name="slug" value={r.slug} /><input type="hidden" name="handle" value={r.review} /><button className="link">Delete review</button></form>
                : r.game && !r.game.hidden && !r.review && !r.comment && <Act act="hide" slug={r.slug} label="Hide game" />}
              <Act act="dismiss" id={r.id} label="Close report" />
            </div>
          </li>
        ))}</ul>
      </section>
      {waiting.length > 0 && <section className="narrow">
        <h2>Skills to review</h2>
        <p>Read the whole text. Don&apos;t publish one that tells an AI to leak data, run hidden commands or fetch things from unknown sites.</p>
        <ul className="reviews">{waiting.map((s) => (
          <li key={s.slug}><p className="review-by"><strong>{s.title}</strong> <span className="muted">by {s.by}, {when(s.created)}</span></p><p>{s.summary}</p><pre className="code">{s.body}</pre>
            <div className="row small"><Act act="skill-publish" slug={s.slug} label="Publish skill" /><Act act="skill-delete" slug={s.slug} label="Delete skill" /></div></li>
        ))}</ul>
      </section>}
      <section>
        <h2>Games</h2>
        {user.admin && <p>Featured games take turns as game of the day when you haven&apos;t picked one. The developer gets a notification when you feature their game.</p>}
        <div className="scroll"><table>
          <thead><tr><th>Game</th><th>Maker</th><th>Rating</th><th>Plays</th><th>Actions</th></tr></thead>
          <tbody>{[...games].sort((a, b) => b.created - a.created).map((g) => (
            <tr key={g.slug}><td><Link href={`/games/${g.slug}`}>{g.title}</Link>{g.hidden && " (hidden)"}</td><td>{g.maker}</td><td>{g.ratingCount ? `${(g.ratingSum / g.ratingCount).toFixed(1)} (${g.ratingCount})` : "None"}</td><td>{plays[g.slug] ?? 0}</td>
              <td><div className="row small"><Act act={g.hidden ? "show" : "hide"} slug={g.slug} label={g.hidden ? "Show" : "Hide"} />{user.admin && <form action={setFeatured}><input type="hidden" name="slug" value={g.slug} /><input type="hidden" name="on" value={g.featured ? "" : "1"} /><button className="link">{g.featured ? "Stop featuring" : "Feature"}</button></form>}{user.admin && <Link href={`/games/${g.slug}/edit`}>Edit</Link>}</div></td></tr>
          ))}</tbody>
        </table></div>
      </section>
      {user.admin && <section className="narrow">
        <h2>Moderators</h2>
        <p>They can hide games, remove reviews and comments, approve skills and close reports. They can&apos;t pick games, write posts, edit games or close accounts.</p>
        <ModeratorForm />
        {!!team?.length && <ul className="reviews">{team.map((h) => (
          <li key={h}><p className="review-by"><Link href={`/u/${h}`}>{h}</Link></p><form action={removeModerator} className="small"><input type="hidden" name="handle" value={h} /><button className="link">Remove as moderator</button></form></li>
        ))}</ul>}
      </section>}
      {user.admin && <section className="narrow">
        <h2>Close an account</h2>
        <p>Signs the person out for good, hides their games and removes their reviews and comments.</p>
        <form action={moderate} className="row"><input type="hidden" name="act" value="ban" /><label className="grow"><span className="sr">Username</span><input name="handle" required placeholder="Username" autoCapitalize="none" /></label><button className="btn btn-danger">Close account</button></form>
      </section>}
      {user.admin && <section className="narrow" id="write">
        <h2>{editing ? `Edit ${editing.title}` : "Write a post or guide"}</h2>
        <PostForm key={edit ?? "new"} post={editing} />
        {posts && posts.length > 0 && <><h3>Published here</h3><ul className="reviews">{posts.map((p) => (
          <li key={p.kind + p.slug}><p className="review-by"><Link href={`/${p.kind === "guide" ? "guides" : "blog"}/${p.slug}`}>{p.title}</Link></p><div className="row small"><Link href={`/admin?edit=${p.kind}:${p.slug}#write`}>Edit</Link><form action={deletePost}><input type="hidden" name="slug" value={p.slug} /><input type="hidden" name="kind" value={p.kind} /><button className="link">Delete</button></form></div></li>
        ))}</ul></>}
      </section>}
    </div>
  );
}
