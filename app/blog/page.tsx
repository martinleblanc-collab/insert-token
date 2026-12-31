import type { Metadata } from "next";
import { ArticleList } from "@/components/bits";
import { getPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Blog", description: "News, ideas and opinions about making games with AI." };
export default async function Page() {
  return (
    <div className="wrap page">
      <h1>Blog</h1>
      <p className="lead">News, ideas and opinions about making games with AI.</p>
      <ArticleList base="/blog" posts={await getPosts("blog")} />
    </div>
  );
}
