import Link from "next/link";
import type { Branch } from "@/lib/remix";
import { enoughRatings, loved, percent } from "@/lib/games";

export function Family({ tree, here }: { tree: Branch; here: string }) {
  const g = tree.game;
  return (
    <ul className="tree">
      <li>
        <p>{g.slug === here ? <strong aria-current="page">{g.title}</strong> : <Link href={`/games/${g.slug}`}>{g.title}</Link>} <span className="muted">by {g.makerName}{enoughRatings(g) && `, ${percent(loved(g))} love it`}{g.slug === here && ", this game"}</span></p>
        {tree.children.map((c) => <Family key={c.game.slug} tree={c} here={here} />)}
      </li>
    </ul>
  );
}
