import Link from "next/link";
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
    <section className="recent">
      <h2>Play again</h2>
      <ul>{games.map((g) => (
        <li key={g.slug}><Cover game={g} /><h3><Link href={`/games/${g.slug}`}>{g.title}</Link></h3><PlayButton game={g} className="btn btn-secondary btn-sm" /></li>
      ))}</ul>
    </section>
  );
}
