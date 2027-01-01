import type { MetadataRoute } from "next";
import { publicGames } from "@/lib/games";
import { getPosts } from "@/lib/posts";
import { allSkills } from "@/lib/skills";
import { genreHref } from "@/content/genres";
import { GENRES, TOOLS, isUnclaimed, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [games, guides, posts, skills] = await Promise.all([publicGames(), getPosts("guide"), getPosts("blog"), allSkills()]);
  const at = (p: string, t?: number) => ({ url: siteUrl() + p, ...(t ? { lastModified: new Date(t) } : {}) });
  // The same rules as on the pages themselves: a genre needs a game, a tool needs two.
  const genres = GENRES.filter((g) => games.some((x) => x.genre === g));
  const tools = TOOLS.filter((t) => t !== "Other" && games.filter((x) => x.tool === t).length > 1);
  const makers = [...new Set(games.map((g) => g.maker))].filter((m) => m !== "house" && !isUnclaimed(m));
  return [at(""), at("/games"), at("/genres"), at("/models"), at("/skills"), at("/makers"), at("/picks"), at("/weekly"), at("/guides"), at("/blog"), at("/submit"), at("/connect"), at("/about"), at("/rules"), ...genres.map((g) => at(genreHref(g))), ...tools.map((t) => at(`/made-with/${t.toLowerCase()}`)), ...makers.map((m) => at(`/u/${m}`)), ...games.map((g) => at(`/games/${g.slug}`, g.updated)),
    ...skills.filter((s) => s.live).map((s) => at(`/skills/${s.slug}`, s.created)), ...guides.map((p) => at(`/guides/${p.slug}`, p.date)), ...posts.map((p) => at(`/blog/${p.slug}`, p.date))];
}
