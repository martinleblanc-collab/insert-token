import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getPosts, minutes, render, type Post } from "@/lib/posts";
import { pageMeta } from "@/lib/seo";
import { Crumbs } from "./crumbs";
import { getGame } from "@/lib/games";
import { jsonLd, siteUrl, when } from "@/lib/site";
import { ArticleList } from "./bits";
import { PlayButton } from "./play";

export async function articleMeta(kind: Post["kind"], slug: string): Promise<Metadata> {
  const p = (await getPosts(kind)).find((x) => x.slug === slug);
  if (!p) return { title: "Page not found" };
  const meta = pageMeta({ title: p.title, description: p.description ?? p.summary, path: `/${kind === "guide" ? "guides" : "blog"}/${slug}`, authors: [{ name: p.author }], ownImage: true });
  return { ...meta, openGraph: { ...meta.openGraph, type: "article", publishedTime: new Date(p.date).toISOString() } };
}
export async function Article({ kind, slug }: { kind: Post["kind"]; slug: string }) {
  const [posts, user] = await Promise.all([getPosts(kind), getUser()]);
  const at = posts.findIndex((p) => p.slug === slug);
  if (at < 0) notFound();
  const post = posts[at];
  const base = kind === "guide" ? "/guides" : "/blog";
  const next = post.next ? post.next.flatMap((s) => posts.find((p) => p.slug === s) ?? []) : [...posts.slice(at + 1), ...posts.slice(0, at)].slice(0, 2);
  const about = post.game ? await getGame(post.game) : null;
  const game = about && !about.hidden ? about : null;
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.description ?? post.summary, image: `${siteUrl()}${base}/${slug}/opengraph-image`, mainEntityOfPage: `${siteUrl()}${base}/${slug}`, datePublished: new Date(post.date).toISOString(), url: `${siteUrl()}${base}/${slug}`,
    author: { "@type": post.author === "Insert Token" ? "Organization" : "Person", name: post.author }, publisher: { "@type": "Organization", name: "Insert Token", url: siteUrl() } };
  const mins = minutes(post.body);
  return (
    <div className="wrap page article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <Crumbs items={[[kind === "guide" ? "Guides" : "Blog", base]]} here={post.title} />
      <article>
        <h1>{post.title}</h1>
        <p className="lead">{post.summary}</p>
        <p className="muted">By {post.author}, <time dateTime={new Date(post.date).toISOString().slice(0, 10)}>{when(post.date)}</time>. {mins} {mins === 1 ? "minute" : "minutes"} to read.{" "}
          {user?.admin && !post.builtIn && <Link href={`/admin?edit=${post.kind}:${post.slug}`}>Edit</Link>}</p>
        {game && <div className="about-game"><div><strong>{game.title}</strong><p>{game.tagline}</p></div><div className="row"><PlayButton game={game} full className="btn btn-sm" /><Link className="btn btn-secondary btn-sm" href={`/games/${game.slug}`}>See the game&apos;s page</Link></div></div>}
        <div className="prose" dangerouslySetInnerHTML={{ __html: render(post.body) }} />
      </article>
      {next.length > 0 && <aside><h2>Read next</h2><ArticleList base={base} posts={next} /></aside>}
    </div>
  );
}
