import Link from "next/link";
import { GenreIcon } from "@/components/icons";
import { GENRE_INFO, genreHref } from "@/content/genres";
import { publicGames } from "@/lib/games";
import { pageMeta } from "@/lib/seo";
import { GENRES } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({ title: "Game genres", description: "Free browser games made with AI in every genre: racing, puzzle, strategy, platform games and more. With prompts for making your own.", path: "/genres" });

export default async function Genres() {
  const games = await publicGames();
  return (
    <div className="wrap page">
      <h1>Game genres</h1>
      <p className="lead">Pick a genre to play its games, or to get a prompt for making one yourself.</p>
      <ul className="genre-list">{GENRES.map((g) => {
        const n = games.filter((x) => x.genre === g).length;
        return <li key={g}><GenreIcon genre={g} /><div><h2><Link href={genreHref(g)}>{g}</Link></h2><p>{GENRE_INFO[g].about.split(/(?<=\.) /)[0]}</p></div>{n > 0 && <span className="muted">{n === 1 ? "1 game" : `${n} games`}</span>}</li>;
      })}</ul>
    </div>
  );
}
