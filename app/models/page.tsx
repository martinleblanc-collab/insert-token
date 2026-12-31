import type { Metadata } from "next";
import Link from "next/link";
import { getPlays, publicGames, rankModels, RANK_GAMES, RANK_RATINGS } from "@/lib/games";

export const metadata: Metadata = { title: "AI model leaderboard", description: "Which AI model makes the best games? Ranked by the ratings players give the games.", alternates: { canonical: "/models" } };

const games = (model: string) => `/games?model=${encodeURIComponent(model)}`;
const count = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${n === 1 ? word : `${word}s`}`;

export default async function Models() {
  const { ranked, waiting } = rankModels(await publicGames(), await getPlays());
  return (
    <div className="wrap page">
      <h1>AI model leaderboard</h1>
      <p className="lead">Which AI makes the best games? Players decide, by rating the games made with each model.</p>
      {ranked.length ? (
        <div className="scroll"><table className="board">
          <thead><tr><th className="place"><span className="sr">Place</span></th><th>Model</th><th className="num">Rating</th><th className="num wide">Ratings</th><th className="num">Games</th><th className="num wide">Plays</th><th className="wide">Best game</th></tr></thead>
          <tbody>{ranked.map((r, i) => (
            <tr key={r.model}><td className="place">{i + 1}</td><td><Link href={games(r.model)}>{r.model}</Link></td><td className="num">{r.average.toFixed(1)}</td><td className="num wide">{r.ratings.toLocaleString("en-GB")}</td><td className="num">{r.games}</td><td className="num wide">{r.plays.toLocaleString("en-GB")}</td><td className="wide best"><Link href={`/games/${r.best.slug}`}>{r.best.title}</Link></td></tr>
          ))}</tbody>
        </table></div>
      ) : (
        <div className="empty"><h2>No models are ranked yet</h2><p>A model gets a place once it has {RANK_GAMES} games and {RANK_RATINGS} ratings. Play a few games and rate them to get it going.</p><div className="row"><Link className="btn" href="/games">Rate some games</Link></div></div>
      )}
      {waiting.length > 0 && <section>
        <h2>Not enough ratings yet</h2>
        <ul className="articles">{waiting.map((r) => <li key={r.model}><h3><Link href={games(r.model)}>{r.model}</Link></h3><p>{count(r.games, "game")}, {count(r.ratings, "rating")} so far</p></li>)}</ul>
      </section>}
      <section className="narrow">
        <h2>How it works</h2>
        <ul className="bullets">
          <li>Developers say which model wrote most of their game&apos;s code. We can&apos;t check it, so take small differences lightly.</li>
          <li>The order comes from the ratings alone. Models with few ratings are pulled toward the middle, so one happy player can&apos;t decide it.</li>
          <li>The starter games were made by Claude and count like any other game.</li>
          <li>Nobody can pay for a place.</li>
        </ul>
      </section>
    </div>
  );
}
