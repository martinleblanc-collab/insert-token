import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteComment, deleteReview } from "@/app/actions";
import { resubmitGame } from "@/app/staff-actions";
import { Award, Developer, Save, GameCard, Stats, Verdict } from "@/components/bits";
import { PickGameForm } from "@/components/pick";
import { LoveForm } from "@/components/love";
import { CommentForm, CopyPrompt, ReplyForm, ReportForm } from "@/components/forms";
import { DecideForm } from "@/components/decide";
import { AwardBanner } from "@/components/award-banner";
import { FollowButton } from "@/components/follow";
import { Family } from "@/components/family";
import { Cover } from "@/components/cover";
import { GenreIcon } from "@/components/icons";
import { Gallery } from "@/components/gallery";
import { WhenBack } from "@/components/refresher";
import { CopyText } from "@/components/from-post";
import { Visit } from "@/components/stats";
import { canSeeStats } from "@/lib/stats";
import { claimMessage } from "@/lib/unclaimed";
import { Crumbs } from "@/components/crumbs";
import { genreHref } from "@/content/genres";
import { pageMeta } from "@/lib/seo";
import { PlayButton } from "@/components/play";
import { ChartBar, Medal, PencilSimple, Shuffle } from "@phosphor-icons/react/dist/ssr";
import { getUser, isStaff } from "@/lib/auth";
import { getAllReviews, getComments, getGame, getPlayers, getPlays, getReviews, isDeveloper, enoughRatings, loved, loves, percent, PLAYS_FROM, publicGames, score, type Comment } from "@/lib/games";
import { emailOn } from "@/lib/email";
import { getHeld, hasPlayed, isWaiting } from "@/lib/fair";
import { requestOrigin } from "@/lib/oauth";
import { newTicket } from "@/lib/ticket";
import { getPicks, pastPicks, pickLabel } from "@/lib/picks";
import { canRemix, familyTree } from "@/lib/remix";
import { getPosts } from "@/lib/posts";
import { ago, hostOf, isUnclaimed, jsonLd, mediaUrl, siteUrl, when } from "@/lib/site";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ published?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await getGame((await params).slug);
  if (!game || game.hidden) return { title: "Game not found", robots: { index: false } };
  const kind = game.genre === "Tech demo" ? "tech demo" : `${game.genre.toLowerCase()} game`;
  // The short description alone doesn't say what the page is, so search results get a sentence more.
  const pitch = /[.!?]$/.test(game.tagline) ? game.tagline : `${game.tagline}.`;
  const meta = pageMeta({ title: `${game.title}: free ${kind} made with AI`, description: `${pitch} Free ${kind} for your browser, made with ${game.tool === "Other" ? "AI" : game.tool} by ${game.makerName}.`, path: `/games/${game.slug}`, ownImage: true });
  return { ...meta, openGraph: { ...meta.openGraph, title: game.title, description: game.tagline } };
}

export default async function GamePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [game, user, { published }] = await Promise.all([getGame(slug), getUser(), searchParams]);
  const owner = !!user && user.handle === game?.maker;
  if (!game || (game.hidden && !owner && !isStaff(user))) notFound();
  const developer = isDeveloper(game, user);
  const [reviews, everyReview, comments, plays, players, all, picks, held, tried] = await Promise.all([getReviews(slug), getAllReviews(slug), getComments(slug), getPlays(), getPlayers(), publicGames(), getPicks(), getHeld(), hasPlayed(slug)]);
  const awards = (["month", "day"] as const).flatMap((kind) =>
    pastPicks(picks, kind).filter((p) => p.slug === slug).slice(0, 1).map((p) => ({ ...p, label: `Game of the ${kind}, ${pickLabel(p.key)}` })));
  const origin = owner && awards.length ? await requestOrigin() : "";
  const mine = everyReview.find((r) => r.handle === user?.handle);
  const waiting = !!mine && isWaiting(held, slug, mine.handle);
  const more = all.filter((g) => g.slug !== slug)
    .sort((a, b) => Number(b.genre === game.genre) - Number(a.genre === game.genre) || score(b) - score(a) || b.created - a.created).slice(0, 4);
  const parent = game.from ? all.find((g) => g.slug === game.from) : undefined;
  const tree = familyTree(game.hidden ? [...all, game] : all, game);
  const played = plays[slug] ?? 0, people = players[slug] ?? 0;
  const ld = {
    "@context": "https://schema.org", "@type": "VideoGame", name: game.title, description: game.tagline, genre: game.genre,
    author: { "@type": "Person", name: game.makerName }, url: `${siteUrl()}/games/${slug}`, datePublished: new Date(game.created).toISOString(), dateModified: new Date(game.updated).toISOString(), isAccessibleForFree: true, image: game.shots?.length ? game.shots.map((s) => siteUrl() + mediaUrl("s", slug, s)) : `${siteUrl()}/games/${slug}/opengraph-image`, gamePlatform: "Web browser", applicationCategory: "Game", operatingSystem: "Any",
    ...(enoughRatings(game) ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Math.round(loved(game) * 100), bestRating: 100, worstRating: 0, ratingCount: game.ratingCount } } : {}),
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
  const story = (await getPosts("guide")).find((p) => p.game === slug);
  const threads = comments.filter((c) => !c.parent).reverse().slice(0, 200);
  return (
    <div className="game">
      {!game.hidden && !owner && <Visit slug={slug} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <Crumbs quiet items={[["Games", "/games"], [game.genre, genreHref(game.genre)]]} here={game.title} />
      <div className="hero">
        <div className="wrap hero-in">
          {game.hidden && game.review && owner && (game.review.state === "waiting" ? <div className="note review-note"><strong>Under review</strong><p>{published ? "Thanks for submitting. " : ""}Your game isn&apos;t public yet. Only you and the moderators can see this page. A moderator looks at every new game, and you get a notification when it&apos;s decided. You can still update it and add images.</p></div>
            : game.review.state === "changes" ? <div className="note note-bad review-note"><strong>Changes needed before your game can go public</strong><blockquote className="pre">{game.review.note}</blockquote><p>Update the game and save it, and it goes back to review. If you only changed your own website, send it again here.</p><form action={resubmitGame}><input type="hidden" name="slug" value={slug} /><button className="btn btn-sm">Send for review again</button></form></div>
            : <div className="note note-bad review-note"><strong>This game was turned down</strong><blockquote className="pre">{game.review.note}</blockquote><p>It isn&apos;t public, and only you can see this page. You can delete it under Update or edit.</p></div>)}
          {game.hidden && game.review && isStaff(user) && !(owner && !user?.admin) && <div className="note review-note"><strong>{game.review.state === "waiting" ? "Waiting for review" : game.review.state === "changes" ? "Sent back for changes" : "Turned down"}</strong><p>By {game.makerName}. Play it, check that it follows the rules, then decide.</p>{game.review.note && <blockquote className="pre">{game.review.note}</blockquote>}<DecideForm slug={slug} /></div>}
          {published && owner && !game.hidden && <p className="note note-good">Your game is live. Share this page and ask someone to play it.</p>}
          {game.hidden && !game.review && <p className="note note-bad">This game is hidden. Only its maker and the moderators can see it.</p>}
          <div className="hero-media">
            <p className="tags"><Link href={genreHref(game.genre)}><GenreIcon genre={game.genre} />{game.genre}</Link></p>
            <Gallery slug={slug} title={game.title} cover={game.clip || game.shots?.length || game.video ? null : <Cover game={game} big />} shots={game.shots ?? []} clip={game.clip} video={game.video} />
          </div>
          <div className="hero-text">
            {awards.map((a) => <Award key={a.label} label={a.label} href="/picks" note={a.note} />)}
            <h1>{game.title}</h1>
            <p className="lead">{game.tagline}</p>
            <Stats game={game} link />
            {game.pick && <figure className="our-pick"><figcaption><Medal weight="fill" aria-hidden />Picked by Insert Token</figcaption><blockquote>{game.pick.note}</blockquote><p><Link href={`/u/${game.pick.by}`}>{game.pick.name}</Link>{game.pick.by === game.maker && ", who also made this game"}</p></figure>}
            <PlayButton game={{ slug, title: game.title, kind: game.kind, url: game.url }} full className="btn btn-play" />
            <p className="hero-note">{game.kind === "link" ? `Opens ${hostOf(game.url)}, the developer's own site` : "Free, opens in a new tab"}</p>
            <div className="row"><Save game={game} full />{canRemix(game) && <Link className="btn btn-secondary" href={`/games/${slug}/remix`}><Shuffle weight="bold" aria-hidden />Remix</Link>}{(owner || user?.admin) && <Link className="btn btn-secondary" href={`/games/${slug}/edit`}><PencilSimple weight="fill" aria-hidden />Update or edit</Link>}{canSeeStats(game, user) && <Link className="btn btn-secondary" href={`/games/${slug}/stats`}><ChartBar weight="fill" aria-hidden />Stats</Link>}</div>
          </div>
        </div>
      </div>
      <div className="wrap page game-body">
        <aside className="game-info">
          {owner && !game.clip && !game.shots?.length && <div className="mega-tip"><strong>Show people your game</strong><p>Pages with a video and screenshots are easier to say yes to. Your AI can make them for you.</p><Link className="btn btn-secondary btn-sm" href={`/games/${slug}/edit#media`}>Add screenshots and video</Link></div>}
          {isUnclaimed(game.maker) && <div className="mega-tip"><strong>Did you make this?</strong><p>We added this game for {game.makerName}, who hasn&apos;t claimed it yet. Claim it to change this page and answer reviews, or report it below to have it removed.</p><div className="row"><Link className="btn btn-secondary btn-sm" href={`/claim/${game.maker.slice(2)}`}>Claim this game</Link>{user?.admin && <CopyText text={claimMessage(user, game.maker.slice(2), game.title)} label="Copy message for the developer" />}</div></div>}
          <h3>How to play</h3>
          <p className="pre">{game.controls}</p>
          <h3>Details</h3>
          <dl>
            <dt>Developer</dt><dd>{game.maker === "house" ? game.makerName : <><Link href={`/u/${game.maker}`}>{game.makerName}</Link>{!owner && !isUnclaimed(game.maker) && <> (<Link href={`/messages/${game.maker}`}>send a message</Link>)</>}</>}</dd>
            {!owner && game.maker !== "house" && !isUnclaimed(game.maker) && <dd className="follow"><FollowButton handle={game.maker} name={game.makerName} on={!!user?.following?.includes(game.maker)} member={!!user} small /></dd>}
            {game.post && <><dt>Found on</dt><dd><a href={game.post} target="_blank" rel="noopener noreferrer nofollow">X</a></dd></>}
            {game.from && <><dt>Remixed from</dt><dd>{parent ? <><Link href={`/games/${parent.slug}`}>{parent.title}</Link> by {parent.makerName}</> : "A game that is no longer here"}</dd></>}
            <dt>Made with</dt><dd><Link href={game.tool === "Other" ? "/games?tool=Other" : `/made-with/${game.tool.toLowerCase()}`}>{game.tool === "Other" ? "Another AI" : game.tool}</Link></dd>
            {game.model && <><dt>Model</dt><dd><Link href={`/games?model=${encodeURIComponent(game.model)}`}>{game.model}</Link></dd></>}
            {!!game.services?.length && <><dt>Services</dt><dd>{game.services.map((s, i) => <span key={s}>{i > 0 && ", "}<Link href={`/games?q=${encodeURIComponent(s)}`}>{s}</Link></span>)}</dd></>}
            {(game.touch || !isUnclaimed(game.maker)) && <><dt>Phones</dt><dd>{game.touch ? "Works on phones" : "Best on a computer"}</dd></>}
            <dt>Last updated</dt><dd>{ago(game.updated).replace(/^./, (c) => c.toUpperCase())}</dd>
            <dt>Added</dt><dd>{when(game.created)}</dd>
            {(played >= PLAYS_FROM || (played > 0 && canSeeStats(game, user))) && <><dt>Played</dt><dd>{played.toLocaleString("en-GB")} {played === 1 ? "time" : "times"}{people > 0 && people < played && ` by ${people.toLocaleString("en-GB")} ${people === 1 ? "person" : "people"}`}</dd></>}
          </dl>
          {user?.admin && !game.hidden && <PickGameForm slug={slug} note={game.pick?.note} />}
          {!owner && <div className="small"><ReportForm slug={slug} /></div>}
        </aside>
        <div className="game-main">
          {origin && !game.hidden && <AwardBanner origin={origin} code={game.kind === "link" ? "" : newTicket(user!, slug)} slug={slug} title={game.title} award={awards[0].label.replace(/^G/, "g")} image={`${origin}/badge/${slug}/${awards[0].key}?flat`} hosted={game.kind !== "link"} />}
          {game.description && <section><h2>About this game</h2><p className="pre">{game.description}</p></section>}
          {story && <section><h2>How it was made</h2><p><Link href={`/guides/${story.slug}`}>{story.title}</Link>. {story.summary}</p></section>}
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
            {enoughRatings(game) && (
              <div className="spread">
                <p className="spread-big">{percent(loved(game))}<span>love it</span></p>
                <ul>{([["Love it", game.loveCount ?? 0], ["Needs work", game.ratingCount - (game.loveCount ?? 0)]] as const).map(([name, c]) => <li key={name}><span>{name}</span><span className="bar"><span style={{ width: `${(c / game.ratingCount) * 100}%` }} /></span><span>{c}</span></li>)}</ul>
              </div>
            )}
            {owner ? <p className="muted">You made this, so you can reply to reviews but not write one.</p>
              : tried || mine ? <>{waiting && <p className="note">Thanks for your rating. A moderator looks at it before it shows and counts. We check some ratings to keep the ratings fair.</p>}<LoveForm slug={slug} mine={mine && { love: loves(mine), text: mine.text }} member={!!user} mails={emailOn()} /></>
              : <div className="note played-first"><p>Play the game first, then rate it here.</p><PlayButton game={{ slug, title: game.title, kind: game.kind, url: game.url }} className="btn btn-secondary btn-sm" /><WhenBack /></div>}
            {!reviews.length && !owner && <p>Be the first to rate it. It takes one tap, and the first one means the most to a maker.</p>}
            <ul className="reviews">
              {reviews.slice(0, 200).map((r) => (
                <li key={r.handle}>
                  <p className="review-by"><Link href={`/u/${r.handle}`}>{r.name}</Link> <Verdict rating={r.rating} /> <span className="muted">{ago(r.at)}</span></p>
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
