import type { Metadata } from "next";
import { ArticleList } from "@/components/bits";
import { getPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Guides", description: "Learn to make a browser game with AI, from the first prompt to a finished upload." };
export default async function Page() {
  return (
    <div className="wrap page">
      <h1>Guides</h1>
      <p className="lead">Learn to make a browser game with AI, from the first prompt to a finished upload.</p>
      <ArticleList base="/guides" posts={await getPosts("guide")} />
    </div>
  );
}
