import { ArrowSquareOut, Play } from "@phosphor-icons/react/dist/ssr";
import { recentSlugs } from "@/lib/fair";
import { publicGames } from "@/lib/games";
import { Cover } from "./cover";
import { PlayButton } from "./play";

/** The games this person played last, one click from playing again. Shows nothing to someone who hasn't played yet. */
export async function Recent({ max = 4 }: { max?: number }) {
  const [slugs, all] = await Promise.all([recentSlugs(), publicGames()]);
  const games = slugs.flatMap((slug) => all.find((g) => g.slug === slug) ?? []).slice(0, max);
  if (!games.length) return null;
  return (
    <div className="recent" role="group" aria-labelledby="recent">
      <p id="recent">Play again</p>
      <ul>{games.map((g) => (
        <li key={g.slug}><PlayButton game={g} className="recent-game"><Cover game={g} /><strong>{g.title}</strong>{g.kind === "link" ? <ArrowSquareOut weight="bold" aria-hidden /> : <Play weight="fill" aria-hidden />}</PlayButton></li>
      ))}</ul>
    </div>
  );
}
