import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { Grid } from "@/components/bits";
import { Featured } from "@/components/featured";
import { Filters } from "@/components/filters";
import { getHeat, getPlays, publicGames, searchGames, sortGames } from "@/lib/games";
import { getPicks, today } from "@/lib/picks";
import { GENRES, SORTS, TOOLS, type Sort, genreHref } from "@/lib/site";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** A genre has its own page. Every other filter counts as the page with all games. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { genre: chosen, ...rest } = await searchParams;
  const genre = GENRES.find((g) => g === chosen);
  const only = genre && !Object.values(rest).some(Boolean);
  const all = pageMeta({ title: "Free vibe coded games", description: "Find free browser games made with AI. Search by genre, AI tool, model and rating, and play right away without an account.", path: "/games" });
  return only ? { ...all, alternates: { canonical: genreHref(genre) } } : all;
}
const PER_PAGE = 48;

export default async function Games({ searchParams }: Props) {
  const raw = await searchParams;
  const one = (k: string) => { const v = raw[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const q = one("q").slice(0, 80);
  const genre = GENRES.find((g) => g === one("genre")) ?? "";
  const tool = TOOLS.find((t) => t === one("tool")) ?? "";
  const model = one("model").slice(0, 40);
  const touch = one("touch") === "1";
  const chosen = one("sort");
  const sort = chosen in SORTS ? (chosen as Sort) : "";

  const [all, plays, heat] = await Promise.all([publicGames(), getPlays(), getHeat()]);
  let list = all.filter((g) => (!genre || g.genre === genre) && (!tool || g.tool === tool) && (!model || g.model === model) && (!touch || g.touch));
  if (sort === "featured") {
    const picks = await getPicks();
    const now = [picks.day[today()]?.slug, picks.month[today().slice(0, 7)]?.slug];
    list = list.filter((g) => g.featured || now.includes(g.slug));
  }
  // A search is ordered by relevance unless a sort is chosen.
  list = q ? (sort ? sortGames(searchGames(list, q), sort, plays, heat) : searchGames(list, q)) : sortGames(list, sort || "new", plays, heat);
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(one("page")) || 1));

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, genre, tool, model, touch: touch ? "1" : "", sort, ...patch })) if (v) p.set(k, v);
    return `/games${p.size ? `?${p}` : ""}`;
  };
  const heading = genre === "Tech demo" ? "Tech demos" : genre ? `${genre} games` : model ? `Made with ${model}` : sort === "featured" ? "Featured games" : "Games";
  // Without other filters, Featured shows our picks the way a magazine would.
  const spotlight = sort === "featured" && !q && !genre && !tool && !model && !touch;
  const filtered = !!(q || genre || tool || model || touch || sort);
  return (
    <div className="wrap page browse">
      <div className="browse-top"><h1>{heading}</h1>{!spotlight && <p className="muted count" role="status">{list.length === 1 ? "1 game" : `${list.length} games`}{q && <> for “{q}”</>}</p>}{filtered && <Link className="browse-clear" href="/games">Clear filters</Link>}</div>
      {model && genre && <p className="muted">Made with {model}.</p>}
      <Filters now={{ q, genre, tool, sort, touch, model }} />
      {spotlight ? <Featured /> : list.length ? <><h2 className="sr">Results</h2><Grid games={list.slice((page - 1) * PER_PAGE, page * PER_PAGE)} /></> : (
        <div className="empty">
          <h2>No games found</h2>
          <p>Try fewer filters, or submit the first one.</p>
          <div className="row"><Link className="btn" href="/games">Clear filters</Link><Link className="btn btn-secondary" href="/submit">Submit a game</Link></div>
        </div>
      )}
      {pages > 1 && !spotlight && (
        <nav className="row pager" aria-label="Pages">
          {page > 1 && <Link className="btn btn-secondary" href={href({ page: String(page - 1) })}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-secondary" href={href({ page: String(page + 1) })}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
