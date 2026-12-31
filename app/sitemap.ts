import type { MetadataRoute } from "next";
import { publicGames } from "@/lib/games";
import { getPosts } from "@/lib/posts";
import { allSkills } from "@/lib/skills";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [games, guides, posts, skills] = await Promise.all([publicGames(), getPosts("guide"), getPosts("blog"), allSkills()]);
  const at = (p: string, t?: number) => ({ url: siteUrl() + p, ...(t ? { lastModified: new Date(t) } : {}) });
  return [at(""), at("/games"), at("/models"), at("/skills"), at("/makers"), at("/picks"), at("/guides"), at("/blog"), at("/submit"), at("/connect"), at("/about"), ...games.map((g) => at(`/games/${g.slug}`, g.updated)),
    ...skills.filter((s) => s.live).map((s) => at(`/skills/${s.slug}`, s.created)), ...guides.map((p) => at(`/guides/${p.slug}`, p.date)), ...posts.map((p) => at(`/blog/${p.slug}`, p.date))];
}
