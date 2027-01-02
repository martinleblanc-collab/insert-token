import Link from "next/link";
import { Award, GameCard, hasRating, LastPlayed, Plays, Rating, Save } from "@/components/bits";
import { CardClip } from "@/components/gallery";
import { Cover } from "@/components/cover";
import { PlayButton } from "@/components/play";
import { publicGames, score, type Game } from "@/lib/games";
import { gameOfDay, getPicks, pastPicks, pickLabel, today } from "@/lib/picks";
import { mediaUrl } from "@/lib/site";

function Spot({ game, label, note }: { game: Game; label: string; note?: string }) {
  const said = note || game.pick?.note;
  return (
    <article className="spot">
      <div className="card-top"><Cover game={game} big />{game.clip && <CardClip src={mediaUrl("v", game.slug, game.clip)} />}<Award label={label} /><Save game={game} /></div>
      <div className="spot-text">
        <h3><Link href={`/games/${game.slug}`}>{game.title}</Link></h3>
        <p>{game.tagline}</p>
        {said && <blockquote>“{said}”</blockquote>}
        <div className="spot-foot"><PlayButton game={game} className="btn" /><p className="card-meta">{hasRating(game) && <span className="card-love"><Rating game={game} /></span>}<Plays slug={game.slug} /><LastPlayed game={game} /></p></div>
        <p className="small">by {game.maker === "house" ? game.makerName : <Link href={`/u/${game.maker}`}>{game.makerName}</Link>}</p>
      </div>
    </article>
  );
}

/** What we picked: today's and this month's game up front, then the other featured games, then the earlier picks. */
export async function Featured() {
  const [picks, games] = await Promise.all([getPicks(), publicGames()]);
  const find = (slug?: string) => games.find((g) => g.slug === slug), key = today(), now = key.slice(0, 7);
  const day = gameOfDay(games, picks), month = find(picks.month[now]?.slug);
  const more = games.filter((g) => (g.featured || g.pick) && g !== day && g !== month).sort((a, b) => score(b) - score(a) || b.created - a.created);
  const past = (kind: "day" | "month") => pastPicks(picks, kind).filter((p) => p.key !== key && p.key !== now).slice(0, 24).flatMap((p) => { const game = find(p.slug); return game ? [{ ...p, game }] : []; });
  const lists = [{ title: "Earlier games of the day", items: past("day") }, { title: "Earlier games of the month", items: past("month") }].filter((l) => l.items.length);
  return (
    <div className="featured">
      <section aria-label="Picked right now" className="spots">
        {day && <Spot game={day} label={day === month ? "Game of the day and month" : "Game of the day"} note={picks.day[key]?.slug === day.slug ? picks.day[key].note : undefined} />}
        {month && month !== day && <Spot game={month} label="Game of the month" note={picks.month[now]?.note} />}
      </section>
      {more.length > 0 && <section><h2>More games we like</h2><div className="grid">{more.map((g) => <GameCard key={g.slug} game={g} />)}</div></section>}
      {lists.map((l) => <section key={l.title}><h2>{l.title}</h2><div className="grid">{l.items.map((i) => <div key={i.key} className="pick"><p className="pick-day">{pickLabel(i.key)}</p><GameCard game={i.game} />{i.note && <p className="pick-note">{i.note}</p>}</div>)}</div></section>)}
    </div>
  );
}
