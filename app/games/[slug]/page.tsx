import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteComment, deleteReview } from "@/app/actions";
import { Developer, GameCard, Stars, Stats } from "@/components/bits";
import { CommentForm, CopyPrompt, ReplyForm, ReportForm, ReviewForm } from "@/components/forms";
import { Family } from "@/components/family";
import { Cover } from "@/components/cover";
import { GenreIcon } from "@/components/icons";
import { Gallery } from "@/components/gallery";
import { PlayButton } from "@/components/play";
import { PencilSimple, Shuffle } from "@phosphor-icons/react/dist/ssr";
import { getUser, isStaff } from "@/lib/auth";
import { average, getComments, getGame, getPlays, getReviews, isDeveloper, publicGames, score, type Comment } from "@/lib/games";
import { getPicks, pastPicks, pickLabel } from "@/lib/picks";
import { canRemix, familyTree } from "@/lib/remix";
import { ago, hostOf, when } from "@/lib/site";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ published?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await getGame((await params).slug);
  if (!game || game.hidden) return { title: "Game not found", robots: { index: false } };
  return {
    title: game.title, description: game.tagline, alternates: { canonical: `/games/${game.slug}` },
    openGraph: { title: game.title, description: game.tagline, ...(game.cover ? { images: [`/c/${game.slug}/${game.cover}`] } : {}) },
  };
}

export default async function GamePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [game, user, { published }] = await Promise.all([getGame(slug), getUser(), searchParams]);
  const owner = !!user && user.handle === game?.maker;
  if (!game || (game.hidden && !owner && !isStaff(user))) notFound();
  const developer = isDeveloper(game, user);
  const [reviews, comments, plays, all, picks] = await Promise.all([getReviews(slug), getComments(slug), getPlays(), publicGames(), getPicks()]);
  const awards = (["month", "day"] as const).flatMap((kind) =>
    pastPicks(picks, kind).filter((p) => p.slug === slug).slice(0, 1).map((p) => ({ ...p, label: `Game of the ${kind}, ${pickLabel(p.key)}` })));
  const mine = reviews.find((r) => r.handle === user?.handle);
  const more = all.filter((g) => g.slug !== slug)
    .sort((a, b) => Number(b.genre === game.genre) - Number(a.genre === game.genre) || score(b) - score(a) || b.created - a.created).slice(0, 4);
  const parent = game.from ? all.find((g) => g.slug === game.from) : undefined;
  const tree = familyTree(game.hidden ? [...all, game] : all, game);
  const played = plays[slug] ?? 0;
  const ld = {
    "@context": "https://schema.org", "@type": "VideoGame", name: game.title, description: game.tagline, genre: game.genre,
    author: { "@type": "Person", name: game.makerName }, gamePlatform: "Web browser", applicationCategory: "Game", operatingSystem: "Any",
    ...(game.ratingCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: average(game).toFixed(1), ratingCount: game.ratingCount } } : {}),
  };
  const note = (c: Comment) => c.gone ? <p className="muted">This comment was removed.</p> : (
    <div className={c.dev ? "by-dev" : undefined}>
      <p className="review-by"><Link href={`/u/${c.handle}`}>{c.name}</Link> {c.dev && <Developer />} <span className="muted">{ago(c.at)}</span></p>
      <p className="pre">{c.text}</p>
      <div className="row small">
        {user && !c.parent && <CommentForm slug={slug} parent={c.id} developer={developer} />}
        {(c.handle === user?.handle || isStaff(user)) && <form action={deleteComment}><input type="hidden" name="slug" value={slug} /><input type="hidden" name="id" value={c.id} /><button className="link">Delete</button></form>}
        {c.handle !== user?.handle && <ReportForm slug={slug} comment={c.id} />}
      </div>
    </div>
  );
  const threads = comments.filter((c) => !c.parent).reverse().slice(0, 200);
  return (
    <div className="game">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="hero">
        <div className="wrap hero-in">
          {published && owner && !game.hidden && <p className="note note-good">Your game is live. Share this page and ask someone to play it.</p>}
          {game.hidden && <p className="note note-bad">This game is hidden. Only its maker and the moderators can see it.</p>}
          <div className="hero-media">
            <p className="tags"><Link href={`/games?genre=${encodeURIComponent(game.genre)}`}><GenreIcon genre={game.genre} />{game.genre}</Link>{awards.map((a) => <Link key={a.label} className={a.label.includes("month") ? "tag-month" : "tag-pick"} href="/picks" title={a.note}>{a.label}</Link>)}</p>
            <Gallery slug={slug} title={game.title} cover={<Cover game={game} big />} shots={game.shots ?? []} clip={game.clip} video={game.video} />
          </div>
          <div className="hero-text">
            <h1>{game.title}</h1>
            <p className="lead">{game.tagline}</p>
            <Stats game={game} link />
            <PlayButton game={{ slug, title: game.title, kind: game.kind, url: game.url }} full className="btn btn-play" />
            <p className="hero-note">{game.kind === "link" ? `Opens ${hostOf(game.url)}, the developer's own site` : "Free, opens in a new tab"}</p>
            {(canRemix(game) || owner || user?.admin) && <div className="row">{canRemix(game) && <Link className="btn btn-secondary" href={`/games/${slug}/remix`}><Shuffle weight="bold" aria-hidden />Remix</Link>}{(owner || user?.admin) && <Link className="btn btn-secondary" href={`/games/${slug}/edit`}><PencilSimple weight="fill" aria-hidden />Edit</Link>}</div>}
          </div>
        </div>
      </div>
      <div className="wrap page game-body">
        <aside className="game-info">
          {owner && !game.clip && !game.shots?.length && <div className="mega-tip"><strong>Show people your game</strong><p>Pages with a video and screenshots are easier to say yes to. Your AI can make them for you.</p><Link className="btn btn-secondary btn-sm" href={`/games/${slug}/edit#media`}>Add screenshots and video</Link></div>}
          <h3>How to play</h3>
          <p className="pre">{game.controls}</p>
          <h3>Details</h3>
          <dl>
            <dt>Developer</dt><dd>{game.maker === "house" ? game.makerName : <><Link href={`/u/${game.maker}`}>{game.makerName}</Link>{!owner && <> (<Link href={`/messages/${game.maker}`}>send a message</Link>)</>}</>}</dd>
            {game.from && <><dt>Remixed from</dt><dd>{parent ? <><Link href={`/games/${parent.slug}`}>{parent.title}</Link> by {parent.makerName}</> : "A game that is no longer here"}</dd></>}
            <dt>Made with</dt><dd><Link href={`/games?tool=${game.tool}`}>{game.tool === "Other" ? "Another AI" : game.tool}</Link></dd>
            {game.model && <><dt>Model</dt><dd><Link href={`/games?model=${encodeURIComponent(game.model)}`}>{game.model}</Link></dd></>}
            {!!game.services?.length && <><dt>Services</dt><dd>{game.services.map((s, i) => <span key={s}>{i > 0 && ", "}<Link href={`/games?q=${encodeURIComponent(s)}`}>{s}</Link></span>)}</dd></>}
            <dt>Phones</dt><dd>{game.touch ? "Works on phones" : "Best on a computer"}</dd>
            <dt>Last updated</dt><dd>{ago(game.updated).replace(/^./, (c) => c.toUpperCase())}</dd>
            <dt>Added</dt><dd>{when(game.created)}</dd>
            {played > 0 && <><dt>Played</dt><dd>{played.toLocaleString("en-GB")} {played === 1 ? "time" : "times"}</dd></>}
          </dl>
          {!owner && <div className="small"><ReportForm slug={slug} /></div>}
        </aside>
        <div className="game-main">
          {game.description && <section><h2>About this game</h2><p className="pre">{game.description}</p></section>}
          {game.prompt && (
            <section className="panel">
              <h2>The prompt that started it</h2>
              <blockquote className="pre">{game.prompt}</blockquote>
              <CopyPrompt text={game.prompt} />
            </section>
          )}
          {tree && <section><h2>Family tree</h2><Family tree={tree} here={slug} /></section>}
          <section id="reviews" >
            <h2>Reviews</h2>
            {game.ratingCount > 0 && (
              <div className="spread">
                <p className="spread-big">{average(game).toFixed(1)}<Stars value={average(game)} /></p>
                <ul>{[5, 4, 3, 2, 1].map((n) => {
                  const c = reviews.filter((r) => r.rating === n).length;
                  return <li key={n}><span>{n}</span><span className="bar"><span style={{ width: `${reviews.length ? (c / reviews.length) * 100 : 0}%` }} /></span><span>{c}</span></li>;
                })}</ul>
              </div>
            )}
            {owner ? <p className="muted">You made this, so you can reply to reviews but not write one.</p>
              : user ? <ReviewForm key={mine?.at ?? 0} slug={slug} mine={mine} />
              : <p className="note"><Link href={`/login?next=/games/${slug}`}>Sign in</Link> or <Link href={`/signup?next=/games/${slug}`}>create an account</Link> to rate and review.</p>}
            {!reviews.length && <p>No reviews yet. The first one means the most to a maker.</p>}
            <ul className="reviews">
              {reviews.slice(0, 200).map((r) => (
                <li key={r.handle}>
                  <p className="review-by"><Link href={`/u/${r.handle}`}>{r.name}</Link> <Stars value={r.rating} /> <span className="muted">{ago(r.at)}</span></p>
                  {r.text && <p className="pre">{r.text}</p>}
                  {r.reply && <div className="replies by-dev"><p className="review-by"><strong>{game.makerName}</strong> <Developer /> <span className="muted">{ago(r.reply.at)}</span></p><p className="pre">{r.reply.text}</p></div>}
                  <div className="row small">
                    {developer && <ReplyForm slug={slug} handle={r.handle} has={!!r.reply} />}
                    {(r.handle === user?.handle || isStaff(user)) && <form action={deleteReview}><input type="hidden" name="slug" value={slug} /><input type="hidden" name="handle" value={r.handle} /><button className="link">Delete</button></form>}
                    {r.handle !== user?.handle && <ReportForm slug={slug} review={r.handle} />}
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section id="comments" >
            <h2>Comments</h2>
            {user ? <CommentForm slug={slug} developer={developer} />
              : <p className="note"><Link href={`/login?next=/games/${slug}`}>Sign in</Link> or <Link href={`/signup?next=/games/${slug}`}>create an account</Link> to comment.</p>}
            {threads.length > 0 && <ul className="reviews">
              {threads.map((c) => {
                const replies = comments.filter((r) => r.parent === c.id);
                return <li key={c.id}>{note(c)}{replies.length > 0 && <ul className="replies">{replies.map((r) => <li key={r.id}>{note(r)}</li>)}</ul>}</li>;
              })}
            </ul>}
          </section>
        </div>
        <section className="game-more"><h2>Play next</h2><div className="grid">{more.map((g) => <GameCard key={g.slug} game={g} />)}</div></section>
      </div>
    </div>
  );
}
