import { pageMeta } from "@/lib/seo";
import { ArticleList } from "@/components/bits";
import { getPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({ title: "Guides: how to make games with AI", description: "Free guides to making browser games with AI: your first game, prompts that work, phone controls, fixing bugs and where to publish.", path: "/guides" });
export default async function Page() {
  return (
    <div className="wrap page">
      <h1>Guides</h1>
      <p className="lead">Learn to make a browser game with AI, from the first prompt to a finished upload.</p>
      <ArticleList base="/guides" posts={await getPosts("guide")} />
    </div>
  );
}
