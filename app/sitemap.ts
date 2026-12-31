import type { MetadataRoute } from "next";
import { publicGames } from "@/lib/games";
import { getPosts } from "@/lib/posts";
import { allSkills } from "@/lib/skills";
import { GENRES, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [games, guides, posts, skills] = await Promise.all([publicGames(), getPosts("guide"), getPosts("blog"), allSkills()]);
  const at = (p: string, t?: number) => ({ url: siteUrl() + p, ...(t ? { lastModified: new Date(t) } : {}) });
  // A genre with one or two games is too thin to be worth a search result.
  const genres = GENRES.filter((g) => games.filter((x) => x.genre === g).length > 2);
  return [at(""), at("/games"), at("/models"), at("/skills"), at("/makers"), at("/picks"), at("/guides"), at("/blog"), at("/submit"), at("/connect"), at("/about"), at("/rules"), ...genres.map((g) => at(`/games?genre=${encodeURIComponent(g)}`)), ...games.map((g) => at(`/games/${g.slug}`, g.updated)),
    ...skills.filter((s) => s.live).map((s) => at(`/skills/${s.slug}`, s.created)), ...guides.map((p) => at(`/guides/${p.slug}`, p.date)), ...posts.map((p) => at(`/blog/${p.slug}`, p.date))];
}
