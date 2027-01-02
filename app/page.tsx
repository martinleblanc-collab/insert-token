import Link from "next/link";
import { AgentPanel } from "@/components/agent";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { GameCard } from "@/components/bits";
import { GenreIcon } from "@/components/icons";
import { Shelf } from "@/components/shelf";
import { Recent } from "@/components/recent";
import { Search } from "@/components/search";
import { getHeat, getPlays, publicGames, rankModels, sortGames, type Game } from "@/lib/games";
import { gameOfDay, getPicks, today, turns } from "@/lib/picks";
import { getPosts } from "@/lib/posts";
import { GENRES, HOME_TITLE, MAX_GAME_MB, SITE, jsonLd, siteUrl, type Sort, genreHref } from "@/lib/site";
import { LIBRARY_SKILLS } from "@/content/library";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { ...pageMeta({ title: HOME_TITLE, description: SITE.description, path: "/" }), title: { absolute: HOME_TITLE } };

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
  const SHOWN = 16;
  const by = (sort: Sort) => sortGames(games, sort, plays, heat).slice(0, SHOWN);
  const featured = [...new Set([day, month, ...turns(games), ...sortGames(games, "top", plays)])].filter((g) => !!g).slice(0, SHOWN);
  const hot = by("hot"), most = by("played");
  // On a quiet or a new site these can be the same list. Then one tab is enough.
  const same = hot.slice(0, 4).every((g, i) => g === most[i]);
  const tabs = [
    { label: "Featured", href: "/games?sort=featured", games: featured }, { label: "Trending", href: "/games?sort=hot", games: hot }, ...(same ? [] : [{ label: "Popular", href: "/games?sort=played", games: most }]),
    { label: "Newest", href: "/games?sort=new", games: by("new") }, { label: "Top rated", href: "/games?sort=top", games: by("top") },
  ];
  const { ranked } = rankModels(games, plays);
  return (
    <div className="wrap page home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: `${siteUrl()}/`, description: SITE.description }) }} />
      <header className="home-top">
        <div className="home-intro"><h1>{SITE.tagline}</h1><p className="lead">Free vibe coded games that people made with Claude, ChatGPT and other AI tools. Play them, rate them, or publish your own. We host it for free.</p></div>
        <form className="search" action="/games" role="search"><Search /></form>
        <nav className="chips" aria-label="Genres"><Link href="/games">All games</Link>{GENRES.filter((g) => games.some((x) => x.genre === g)).map((g) => <Link key={g} href={genreHref(g)}><GenreIcon genre={g} />{g}</Link>)}</nav>
      </header>

      <Recent />
      <h2 className="sr">Games to play</h2>
      <Shelf tabs={tabs.map((t) => ({ ...t, games: t.games.map((g) => g.slug) }))} cards={Object.fromEntries([...new Set(tabs.flatMap((t) => t.games))].map((g) => [g.slug, <GameCard key={g.slug} game={g} label={label(g)} soon={featured.indexOf(g) >= 0 && featured.indexOf(g) < 4} />]))} />
      <AgentPanel />
      <section className="for-devs">
        <div className="head"><h2>For developers</h2><Link href="/submit">Submit a game</Link></div>
        <ul className="choices">
          <li><h3>Free hosting</h3><p>Up to {MAX_GAME_MB} MB per game, with no website or server. Or link to your own site.</p></li>
          <li><h3>Stats for your game</h3><p>See how long people play, where they stop and what breaks. <Link href="/guides/game-stats">How stats work</Link></p></li>
          <li><h3>Ratings and reviews</h3><p>Players tell you what they love and what needs work. You can reply.</p></li>
          <li><h3>Easy updates</h3><p>Send a new version yourself, or let your AI do it. People who saved your game can hear about it.</p></li>
        </ul>
      </section>
      <div className="columns">
        <Picks title="Skills" href="/skills" items={["game-loop", "game-feel", "web-game-playtest"].flatMap((slug) => LIBRARY_SKILLS.filter((s) => s.slug === slug)).map((s) => ({ href: `/skills#${s.slug}`, title: s.title, text: s.summary }))} />
        <Picks title="Guides" href="/guides" items={guides.slice(0, 3).map((p) => ({ href: `/guides/${p.slug}`, title: p.title, text: p.summary }))} />
        <Picks title="Blog" href="/blog" items={posts.slice(0, 3).map((p) => ({ href: `/blog/${p.slug}`, title: p.title, text: p.summary }))} />
      </div>
      <p className="home-learn">{ranked.length ? <>The best-rated AI model right now is {ranked[0].model}. </> : <>Players rate the games, and the ratings rank the AI models that made them. </>}<Link href="/models">See the model leaderboard</Link>. <Link href="/weekly">Get the best new games by email</Link> every Friday.</p>
    </div>
  );
}
