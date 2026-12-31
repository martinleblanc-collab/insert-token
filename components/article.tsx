import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getPosts, minutes, render, type Post } from "@/lib/posts";
import { when } from "@/lib/site";
import { ArticleList } from "./bits";

export async function articleMeta(kind: Post["kind"], slug: string): Promise<Metadata> {
  const p = (await getPosts(kind)).find((x) => x.slug === slug);
  return p ? { title: p.title, description: p.summary, openGraph: { title: p.title, description: p.summary, type: "article" } } : { title: "Page not found" };
}
export async function Article({ kind, slug }: { kind: Post["kind"]; slug: string }) {
  const [posts, user] = await Promise.all([getPosts(kind), getUser()]);
  const at = posts.findIndex((p) => p.slug === slug);
  if (at < 0) notFound();
  const post = posts[at];
  const base = kind === "guide" ? "/guides" : "/blog";
  const next = post.next ? post.next.flatMap((s) => posts.find((p) => p.slug === s) ?? []) : [...posts.slice(at + 1), ...posts.slice(0, at)].slice(0, 2);
  const mins = minutes(post.body);
  return (
    <div className="wrap page article">
      <article>
        <h1>{post.title}</h1>
        <p className="lead">{post.summary}</p>
        <p className="muted">By {post.author}, {when(post.date)}. {mins} {mins === 1 ? "minute" : "minutes"} to read.{" "}
          {user?.admin && !post.builtIn && <Link href={`/admin?edit=${post.kind}:${post.slug}`}>Edit</Link>}</p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: render(post.body) }} />
      </article>
      {next.length > 0 && <aside><h2>Read next</h2><ArticleList base={base} posts={next} /></aside>}
    </div>
  );
}
