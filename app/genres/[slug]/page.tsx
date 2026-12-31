import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Grid } from "@/components/bits";
import { Crumbs } from "@/components/crumbs";
import { CopyPrompt } from "@/components/forms";
import { GENRE_INFO, genreSlug } from "@/content/genres";
import { LIBRARY_SKILLS } from "@/content/library";
import { getPlays, publicGames, sortGames } from "@/lib/games";
import { getPosts } from "@/lib/posts";
import { NOINDEX, pageMeta } from "@/lib/seo";
import { GENRES } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
const load = async ({ params }: Props) => {
  const { slug } = await params;
  const genre = GENRES.find((g) => genreSlug(g) === slug);
  return genre && { slug, genre, info: GENRE_INFO[genre], games: (await publicGames()).filter((g) => g.genre === genre) };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const at = await load(props);
  if (!at) return { title: "Genre not found" };
  // A genre without games stays out of search engines until it has one.
  return { ...pageMeta({ title: `Free ${at.info.plural} made with AI`, description: `Play free ${at.info.plural} in your browser, made with AI and rated by players. Then make your own with a prompt you can copy.`, path: `/genres/${at.slug}` }), ...(at.games.length ? {} : { robots: NOINDEX }) };
}

export default async function GenrePage(props: Props) {
  const [at, plays, guides] = await Promise.all([load(props), getPlays(), getPosts("guide")]);
  if (!at) notFound();
  const { genre, info, games } = at;
  const stories = guides.filter((p) => games.some((g) => g.slug === p.game));
  return (
    <div className="wrap page">
      <Crumbs items={[["Games", "/games"], ["Genres", "/genres"]]} here={genre} />
      <header className="intro"><h1>Free {info.plural} made with AI</h1><p className="lead">{info.about}</p></header>
      {games.length ? <Grid games={sortGames(games, "top", plays)} /> : <div className="empty"><h2>No {info.plural} yet</h2><p>Be the first. The prompt below gets you started.</p><div className="row"><Link className="btn" href="/submit">Submit a game</Link></div></div>}
      <section><h2>Make your own</h2>
        <p>Paste this into Claude, ChatGPT or another AI, and change it to fit your idea. The <Link href="/guides/your-first-game">first-game guide</Link> shows what to do with the answer.</p>
        <pre className="code">{info.prompt}</pre>
        <div className="row"><CopyPrompt text={info.prompt} /></div>
      </section>
      <section><h2>What makes a good one</h2><dl className="tips">{info.tips.map(([t, text]) => <div key={t}><dt>{t}</dt><dd>{text}</dd></div>)}</dl></section>
      <section><h2>Learn more</h2>
        <ul className="articles">
          {stories.map((p) => <li key={p.slug}><h3><Link href={`/guides/${p.slug}`}>{p.title}</Link></h3><p>{p.summary}</p></li>)}
          {info.skills.flatMap((slug) => LIBRARY_SKILLS.filter((s) => s.slug === slug)).map((s) => <li key={s.slug}><h3><Link href={`/skills#${s.slug}`}>{s.title} skill</Link></h3><p>{s.summary}</p></li>)}
        </ul>
      </section>
    </div>
  );
}
