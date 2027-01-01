import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Grid } from "@/components/bits";
import { Crumbs } from "@/components/crumbs";
import { genreHref } from "@/content/genres";
import { getPlays, makerStats, percent, PLAYS_FROM, publicGames, RATINGS_FROM, sortGames } from "@/lib/games";
import { getPosts } from "@/lib/posts";
import { NOINDEX, pageMeta } from "@/lib/seo";
import { TOOLS } from "@/lib/site";

type Props = { params: Promise<{ tool: string }> };
/** Only tools that someone here has made a game with have a page. */
const load = async ({ params }: Props) => {
  const { tool: slug } = await params;
  const tool = TOOLS.find((t) => t !== "Other" && t.toLowerCase() === slug);
  const games = tool ? (await publicGames()).filter((g) => g.tool === tool) : [];
  return tool && games.length ? { slug, tool, games } : null;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const at = await load(props);
  if (!at) return { title: "Page not found" };
  return { ...pageMeta({ title: `Games made with ${at.tool}`, description: `Play free browser games made with ${at.tool}. See which model wrote them, what players think and how they were made.`, path: `/made-with/${at.slug}` }), ...(at.games.length > 1 ? {} : { robots: NOINDEX }) };
}

export default async function MadeWith(props: Props) {
  const [at, plays, guides] = await Promise.all([load(props), getPlays(), getPosts("guide")]);
  if (!at) notFound();
  const { tool, games } = at;
  const people = new Set(games.map((g) => g.maker)).size;
  const stats = makerStats(games, plays);
  const models = [...new Set(games.flatMap((g) => g.model || []))];
  const genres = [...new Set(games.map((g) => g.genre))];
  const stories = guides.filter((p) => games.some((g) => g.slug === p.game));
  const facts: [string, React.ReactNode][] = [
    ["Games", games.length], [people === 1 ? "Developer" : "Developers", people], ...(stats.plays >= PLAYS_FROM ? [["Plays", stats.plays.toLocaleString("en-GB")] as [string, React.ReactNode]] : []),
    ...(stats.ratings >= RATINGS_FROM ? [["Of ratings say Love it", percent(stats.loved)] as [string, React.ReactNode]] : []),
  ];
  return (
    <div className="wrap page">
      <Crumbs items={[["Games", "/games"]]} here={`Made with ${tool}`} />
      <header className="intro"><h1>Games made with {tool}</h1><p className="lead">Browser games that people made with {tool}. They&apos;re free, and you don&apos;t need an account to play.</p></header>
      <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {models.length > 0 && <p>Models: {models.map((m, i) => <span key={m}>{i > 0 && ", "}<Link href={`/games?model=${encodeURIComponent(m)}`}>{m}</Link></span>)}. See how they rank on the <Link href="/models">model leaderboard</Link>.</p>}
      <p>Genres: {genres.map((g, i) => <span key={g}>{i > 0 && ", "}<Link href={genreHref(g)}>{g}</Link></span>)}.</p>
      <Grid games={sortGames(games, "top", plays)} />
      <section><h2>How to make one</h2>
        <ul className="articles">{[...stories, ...guides.filter((p) => p.slug === "your-first-game" || p.slug === "prompts-that-work")].map((p) => <li key={p.slug}><h3><Link href={`/guides/${p.slug}`}>{p.title}</Link></h3><p>{p.summary}</p></li>)}</ul>
      </section>
    </div>
  );
}
