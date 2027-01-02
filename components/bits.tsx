import Link from "next/link";
import { ChatCircle, GameController, Heart, Medal, Shuffle, Wrench, Star } from "@phosphor-icons/react/dist/ssr";
import { enoughRatings, getLastPlayed, getPlays, loved, loves, percent, PLAYS_FROM, wasUpdated, type Game } from "@/lib/games";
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

/** A percentage once there are enough ratings, and before that the number of people who love it. Nothing when nobody does yet. */
export const Rating = ({ game }: { game: Game }) => !enoughRatings(game) ? <><Heart weight="fill" aria-hidden /><span className="sr">Loved by </span><strong>{game.loveCount}</strong></> : <><Heart weight="fill" aria-hidden /><span className="sr">Loved by </span><strong>{percent(loved(game))}</strong><span className="muted">({game.ratingCount}<span className="sr"> {game.ratingCount === 1 ? "rating" : "ratings"}</span>)</span></>;

export const hasRating = (g: Game) => enoughRatings(g) || !!g.loveCount;

/** Rating, comments and plays at the top of the game page. */
export function Stats({ game }: { game: Game }) {
  const n = game.commentCount ?? 0, rated = hasRating(game);
  return (
    <p className="stats">
      <a className={rated ? "" : "off"} href="#reviews">{rated ? <Rating game={game} /> : <><Heart weight="fill" aria-hidden />{game.ratingCount ? "Be one of the first to rate it" : "Be the first to rate it"}</>}</a>
      {n > 0 && <a href="#comments"><ChatCircle weight="fill" aria-hidden />{n} {n === 1 ? "comment" : "comments"}</a>}
      <Plays slug={game.slug} />
    </p>
  );
}

export function Freshness({ game }: { game: Game }) {
  const t = wasUpdated(game) ? game.updated : game.created;
  return <time dateTime={new Date(t).toISOString()} title={when(t)}>{wasUpdated(game) ? "Updated" : "Added"} {ago(t)}</time>;
}

/** "Played 5 min ago" when someone played it in the last day, otherwise when it was added or updated. */
export async function LastPlayed({ game }: { game: Game }) {
  const at = (await getLastPlayed())[game.slug] ?? 0, min = Math.floor((Date.now() - at) / 6e4);
  if (min >= 24 * 60) return <Freshness game={game} />;
  return <span className={min < 60 ? "is-live" : undefined}>Played {min < 1 ? "just now" : min < 60 ? `${min} min ago` : `${Math.floor(min / 60)} h ago`}</span>;
}

/** Marks everything written by the person who made the game. */
export const Developer = () => <span className="badge badge-dev">Developer</span>;

/** The bookmark on every card and game page. */
export async function Save({ game, full }: { game: Pick<Game, "slug" | "title">; full?: boolean }) {
  const user = await getUser();
  return <SaveToggle slug={game.slug} title={game.title} saved={!!user?.saved?.includes(game.slug)} member={!!user} full={full} />;
}

/** A medal for the game of the day, a star for the month: on the picture of a card, and above the title on the game page. */
export function Award({ label, href, note }: { label: string; href?: string; note?: string }) {
  const name = "award-tag", Icon = label.includes("month") ? Star : Medal;
  const inside = <><Icon weight="fill" aria-hidden />{label}</>;
  return href ? <Link className={name} href={href} title={note}>{inside}</Link> : <span className={name}>{inside}</span>;
}

/** Everything here is true from a game's first day. Ratings and plays join the line above the button once there are enough of them. `soon` loads the picture right away, for the cards at the top of a page. */
export function GameCard({ game, label, soon }: { game: Game; label?: string; soon?: boolean }) {
  return (
    <article className="card">
      <p className="tags"><span><GenreIcon genre={game.genre} />{game.genre}</span></p>
      <div className="card-top"><Cover game={game} soon={soon} />{game.clip && <CardClip src={mediaUrl("v", game.slug, game.clip)} />}{label && <Award label={label} />}<Save game={game} /></div>
      <h3><Link href={`/games/${game.slug}`}>{game.title}</Link></h3>
      <p className="card-pitch">{game.tagline}</p>
      <p className="card-meta">{hasRating(game) && <span className="card-love"><Rating game={game} /></span>}{game.pick && <span><Medal weight="fill" aria-hidden />Our pick</span>}<Plays slug={game.slug} />{game.from && <span><Shuffle weight="bold" aria-hidden />Remix</span>}<LastPlayed game={game} /></p>
      <div className="card-foot"><p className="card-by">by {game.maker === "house" ? game.makerName : <Link href={`/u/${game.maker}`}>{game.makerName}</Link>}</p><PlayButton game={game} className="btn btn-secondary btn-sm" /></div>
    </article>
  );
}

export function Grid({ games }: { games: Game[] }) {
  return <div className="grid">{games.map((g, i) => <GameCard key={g.slug} game={g} soon={i < 4} />)}</div>;
}

export function ArticleList({ posts, base }: { posts: { slug: string; title: string; summary: string }[]; base: string }) {
  return (
    <><h2 className="sr">Articles</h2><ul className="articles">
      {posts.map((p) => (
        <li key={p.slug}><h3><Link href={`${base}/${p.slug}`}>{p.title}</Link></h3><p>{p.summary}</p></li>
      ))}
    </ul></>
  );
}
