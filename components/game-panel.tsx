import Link from "next/link";
import { ArrowSquareOut, Play } from "@phosphor-icons/react/dist/ssr";
import { getUser } from "@/lib/auth";
import { emailOn } from "@/lib/email";
import { getAllReviews, loves, publicGames, score, type Game } from "@/lib/games";
import { isUnclaimed } from "@/lib/site";
import { Save } from "./bits";
import { Cover } from "./cover";
import { FollowButton } from "./follow";
import { LoveForm } from "./love";
import { PlayButton } from "./play";
import { ShareButton } from "./share";

/** What opens on top of a game: rate, save, share, follow and what to play next. */
export async function GamePanel({ game }: { game: Game }) {
  const [user, reviews, all] = await Promise.all([getUser(), getAllReviews(game.slug), publicGames()]);
  const owner = user?.handle === game.maker, mine = user ? reviews.find((r) => r.handle === user.handle) : undefined;
  const next = all.filter((g) => g.slug !== game.slug && g.maker !== user?.handle)
    .sort((a, b) => Number(b.genre === game.genre) - Number(a.genre === game.genre) || score(b) - score(a) || b.created - a.created).slice(0, 3);
  return (
    <>
      {!owner && !game.hidden && <section><h3>What do you think?</h3><LoveForm slug={game.slug} mine={mine && { love: loves(mine), text: mine.text }} member={!!user} mails={emailOn()} /></section>}
      <div className="row"><Save game={game} full /><ShareButton title={game.title} path={`/games/${game.slug}`} /></div>
      <section><h3>Made by</h3><div className="row panel-maker">{game.maker === "house" ? game.makerName : <Link href={`/u/${game.maker}`}>{game.makerName}</Link>}{!owner && game.maker !== "house" && !isUnclaimed(game.maker) && <FollowButton handle={game.maker} name={game.makerName} on={!!user?.following?.includes(game.maker)} member={!!user} small />}</div></section>
      {next.length > 0 && <section><h3>Play next</h3><ul className="panel-next">{next.map((g) => {
        const inside = <><Cover game={g} /><strong>{g.title}</strong>{g.kind === "link" ? <ArrowSquareOut weight="bold" aria-hidden /> : <Play weight="fill" aria-hidden />}</>;
        return <li key={g.slug}>{g.kind === "link" ? <PlayButton game={{ slug: g.slug, title: g.title, kind: g.kind, url: g.url }} className="recent-game">{inside}</PlayButton> : <a className="recent-game" href={`/play/${g.slug}`}>{inside}</a>}</li>;
      })}</ul></section>}
      <p className="small"><Link href={`/games/${game.slug}`}>Open the game&apos;s page</Link></p>
    </>
  );
}
export const canRatePanel = async (game: Game) => { const user = await getUser(); return user?.handle !== game.maker && !(await getAllReviews(game.slug)).some((r) => r.handle === user?.handle); };
