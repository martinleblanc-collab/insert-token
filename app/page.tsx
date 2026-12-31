import { AddArt } from "@/components/add-art";
import { UploadSimple } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { AgentPanel } from "@/components/agent";
import { GameCard } from "@/components/bits";
import { GenreIcon } from "@/components/icons";
import { Shelf } from "@/components/shelf";
import { Recent } from "@/components/recent";
import { Search } from "@/components/search";
import { getHeat, getPlays, publicGames, rankModels, sortGames, type Game } from "@/lib/games";
import { gameOfDay, getPicks, today, turns } from "@/lib/picks";
import { getPosts } from "@/lib/posts";
import { GENRES, SITE, type Sort } from "@/lib/site";
import { LIBRARY_SKILLS } from "@/content/library";

export const dynamic = "force-dynamic";

const Head = ({ title, href }: { title: string; href: string }) => <div className="head"><h2>{title}</h2><Link href={href} aria-label={`${title}: see all`}>See all</Link></div>;

function Picks({ title, href, items }: { title: string; href: string; items: { href: string; title: string; text: string }[] }) {
  return (
    <section>
      <Head title={title} href={href} />
      <ul className="picks-list">{items.map((i) => <li key={i.href}><h3><Link href={i.href}>{i.title}</Link></h3><p>{i.text}</p></li>)}</ul>
    </section>
  );
}

/** What the site is, the games, how to publish, then skills, guides and blog. */
export default async function Home() {
  const [games, plays, heat, picks, guides, posts] = await Promise.all([publicGames(), getPlays(), getHeat(), getPicks(), getPosts("guide"), getPosts("blog")]);
  const day = gameOfDay(games, picks);
  const month = games.find((g) => g.slug === picks.month[today().slice(0, 7)]?.slug);
  const label = (g: Game) => (g === day ? "Game of the day" : g === month ? "Game of the month" : undefined);
  const SHOWN = 8;
  // Empty places in the last row invite people to fill them.
  const add = games.length < SHOWN && (
    <article key="add" className="card card-add" style={{ "--span": 4 - (games.length % 4) } as React.CSSProperties}><div className="add-text"><h3>Add your own game</h3><p>Made a game with AI? Publish it here for free.</p><Link className="btn" href="/submit"><UploadSimple weight="bold" aria-hidden />Submit a game</Link></div><span className="add-ground" /><AddArt /></article>
  );
  const shelf = (list: Game[]) => <>{list.slice(0, SHOWN).map((g) => <GameCard key={g.slug} game={g} label={label(g)} />)}{add}</>;
  const by = (sort: Sort) => shelf(sortGames(games, sort, plays, heat));
  const featured = [...new Set([day, month, ...turns(games), ...sortGames(games, "top", plays)])].filter((g) => !!g);
  // A member's game with real pictures if there is one, otherwise a starter game.
  const sample = sortGames(games, "featured", plays).find((g) => g.maker !== "house" && (g.cover || g.shots?.length)) ?? games.find((g) => g.slug === "soft-landing") ?? games[0];
  const { ranked } = rankModels(games, plays);
  return (
    <div className="wrap page home">
      <header className="home-top">
        <div className="home-intro"><h1>{SITE.tagline}</h1><p className="lead">Free browser games that people made with Claude, ChatGPT and other AI tools. Play them, rate them, or add your own.</p></div>
        <form className="search" action="/games" role="search"><Search /></form>
        <nav className="chips" aria-label="Genres"><Link href="/games">All games</Link>{GENRES.filter((g) => games.some((x) => x.genre === g)).map((g) => <Link key={g} href={`/games?genre=${g}`}><GenreIcon genre={g} />{g}</Link>)}</nav>
      </header>

      <Recent />
      <Shelf tabs={[
        { label: "Featured", href: "/games?sort=featured", games: shelf(featured) }, { label: "Trending", href: "/games?sort=hot", games: by("hot") }, { label: "Popular", href: "/games?sort=played", games: by("played") },
        { label: "Newest", href: "/games?sort=new", games: by("new") }, { label: "Top rated", href: "/games?sort=top", games: by("top") },
      ]} />
      {sample && <AgentPanel game={sample} />}
      <div className="columns">
        <Picks title="Skills" href="/skills" items={["game-loop", "game-feel", "web-game-playtest"].flatMap((slug) => LIBRARY_SKILLS.filter((s) => s.slug === slug)).map((s) => ({ href: `/skills#${s.slug}`, title: s.title, text: s.summary }))} />
        <Picks title="Guides" href="/guides" items={guides.slice(0, 3).map((p) => ({ href: `/guides/${p.slug}`, title: p.title, text: p.summary }))} />
        <Picks title="Blog" href="/blog" items={posts.slice(0, 3).map((p) => ({ href: `/blog/${p.slug}`, title: p.title, text: p.summary }))} />
      </div>
      <p className="home-learn">{ranked.length ? <>The best-rated AI model right now is {ranked[0].model}. </> : <>Players rate the games, and the ratings rank the AI models that made them. </>}<Link href="/models">See the model leaderboard</Link>.</p>
    </div>
  );
}
