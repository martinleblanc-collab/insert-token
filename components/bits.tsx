import Link from "next/link";
import { ChatCircle, GameController, Heart, Medal, Shuffle, Sparkle, Wrench } from "@phosphor-icons/react/dist/ssr";
import { enoughRatings, getPlays, isNew, loved, loves, percent, PLAYS_FROM, wasUpdated, type Game } from "@/lib/games";
import { ago, mediaUrl, when } from "@/lib/site";
import { Cover } from "./cover";
import { CardClip } from "./gallery";
import { GenreIcon } from "./icons";
import { PlayButton } from "./play";
import { SaveToggle } from "./save";
import { getUser } from "@/lib/auth";

/** What one person thinks of a game. */
export const Verdict = ({ rating }: { rating: number }) => loves({ rating }) ? <span className="verdict is-love"><Heart weight="fill" aria-hidden />Loves it</span> : <span className="verdict"><Wrench weight="fill" aria-hidden />Needs work</span>;

/** How often a game was played. It counts once a day per person. Long numbers are shortened: 1.2K. */
export async function Plays({ slug }: { slug: string }) {
  const n = (await getPlays())[slug] ?? 0;
  if (n < PLAYS_FROM) return null;
  return <span title={n >= 1000 ? `${n.toLocaleString("en-GB")} plays` : undefined}><GameController weight="fill" aria-hidden />{n.toLocaleString("en", { notation: "compact", maximumFractionDigits: 1 })} {n === 1 ? "play" : "plays"}</span>;
}

/** Rating and comments, the same on every card and at the top of the game page. The game page also shows plays, which cards have a line higher. */
export function Stats({ game, link }: { game: Game; link?: boolean }) {
  const n = game.commentCount ?? 0;
  const rated = enoughRatings(game);
  const rating = rated
    ? <><Heart weight="fill" aria-hidden /><span className="sr">Loved by </span><strong>{percent(loved(game))}</strong><span className="muted">({game.ratingCount}<span className="sr"> {game.ratingCount === 1 ? "rating" : "ratings"}</span>)</span></>
    : game.pick && !link ? <><Medal weight="fill" aria-hidden />Our pick</> : link ? <><Heart weight="fill" aria-hidden />{game.ratingCount ? "Be one of the first to rate it" : "Be the first to rate it"}</> : isNew(game) ? <><Sparkle weight="fill" aria-hidden />New</> : null;
  const comments = <><ChatCircle weight="fill" aria-hidden />{n}<span className={link ? undefined : "sr"}> {n === 1 ? "comment" : "comments"}</span></>;
  return (
    <p className="stats">
      {link ? <a className={rated ? "" : "off"} href="#reviews">{rating}</a> : rating && <span className={rated ? "" : "off"}>{rating}</span>}
      {n > 0 && (link ? <a href="#comments">{comments}</a> : <span>{comments}</span>)}
      {link && <Plays slug={game.slug} />}
    </p>
  );
}

export function Freshness({ game }: { game: Game }) {
  const t = wasUpdated(game) ? game.updated : game.created;
  return <time dateTime={new Date(t).toISOString()} title={when(t)}>{wasUpdated(game) ? "Updated" : "Added"} {ago(t)}</time>;
}

/** Marks everything written by the person who made the game. */
export const Developer = () => <span className="badge badge-dev">Developer</span>;

/** The bookmark on every card and game page. */
export async function Save({ game, full }: { game: Pick<Game, "slug" | "title">; full?: boolean }) {
  const user = await getUser();
  return <SaveToggle slug={game.slug} title={game.title} saved={!!user?.saved?.includes(game.slug)} member={!!user} full={full} />;
}

/** Game of the day or month: on the picture of a card, and above the title on the game page. */
export function Award({ label, href, note }: { label: string; href?: string; note?: string }) {
  const name = `award-tag${label.includes("month") ? " is-month" : ""}`;
  const inside = <><Medal weight="fill" aria-hidden />{label}</>;
  return href ? <Link className={name} href={href} title={note}>{inside}</Link> : <span className={name}>{inside}</span>;
}

/** `soon` loads the picture right away, for the cards at the top of a page. */
export function GameCard({ game, label, soon }: { game: Game; label?: string; soon?: boolean }) {
  return (
    <article className="card">
      <p className="tags"><span><GenreIcon genre={game.genre} />{game.genre}</span></p>
      <div className="card-top"><Cover game={game} soon={soon} />{game.clip && <CardClip src={mediaUrl("v", game.slug, game.clip)} />}{label && <Award label={label} />}<Save game={game} /></div>
      <h3><Link href={`/games/${game.slug}`}>{game.title}</Link></h3>
      <p className="card-pitch">{game.tagline}</p>
      <p className="card-meta"><Plays slug={game.slug} />{game.from && <span><Shuffle weight="bold" aria-hidden />Remix</span>}<Freshness game={game} /></p>
      <div className="card-foot"><Stats game={game} /><PlayButton game={game} className="btn btn-secondary btn-sm" /></div>
    </article>
  );
}

export function Grid({ games }: { games: Game[] }) {
  return <div className="grid">{games.map((g, i) => <GameCard key={g.slug} game={g} soon={i < 4} />)}</div>;
}

export function ArticleList({ posts, base }: { posts: { slug: string; title: string; summary: string }[]; base: string }) {
  return (
    <ul className="articles">
      {posts.map((p) => (
        <li key={p.slug}><h3><Link href={`${base}/${p.slug}`}>{p.title}</Link></h3><p>{p.summary}</p></li>
      ))}
    </ul>
  );
}
