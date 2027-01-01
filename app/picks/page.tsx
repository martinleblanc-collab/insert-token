import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { GameCard } from "@/components/bits";
import { publicGames } from "@/lib/games";
import { gameOfDay, getPicks, pastPicks, pickLabel, today } from "@/lib/picks";

export const metadata = pageMeta({ title: "Game of the day", description: "The best new game made with AI every day, picked by our moderators, and one for each month. Free to play in your browser.", path: "/picks" });
export default async function Page() {
  const [picks, games] = await Promise.all([getPicks(), publicGames()]);
  const lists = (["month", "day"] as const).map((kind) => ({
    kind,
    items: pastPicks(picks, kind).filter((p) => p.key !== today()).slice(0, 60).flatMap((p) => { const game = games.find((g) => g.slug === p.slug); return game ? [{ ...p, game }] : []; }),
  }));
  const now = gameOfDay(games, picks);
  return (
    <div className="wrap page">
      <h1>Game of the day</h1>
      <p className="lead">A new game every day, and one for each month. <Link href="/weekly">Get the week&apos;s best by email</Link>.</p>
      {now && <div className="grid"><GameCard game={now} label="Today" /></div>}
      {lists.filter((l) => l.items.length).map(({ kind, items }) => (
        <section key={kind}>
          <h2>{kind === "month" ? "Games of the month" : "Earlier games of the day"}</h2>
          <div className="grid">{items.map((i) => <div key={i.key} className="pick"><p><strong>{pickLabel(i.key)}</strong></p><GameCard game={i.game} />{i.note && <p className="pick-note">{i.note}</p>}</div>)}</div>
        </section>
      ))}
    </div>
  );
}
