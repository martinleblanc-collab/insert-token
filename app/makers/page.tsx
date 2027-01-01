import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import type { User } from "@/lib/auth";
import { makerStats, percent, publicGames, RATINGS_FROM } from "@/lib/games";
import { isUnclaimed } from "@/lib/site";
import { getDoc } from "@/lib/store";

export const metadata = pageMeta({ title: "Makers", description: "Meet the people making games with AI, and find someone to build with.", path: "/makers" });
const PER_PAGE = 24;

export default async function Makers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q: raw, page: p } = await searchParams;
  const q = String(raw ?? "").slice(0, 40).toLowerCase().trim();
  const games = (await publicGames()).filter((g) => g.maker !== "house" && !isUnclaimed(g.maker));
  const all = [...Map.groupBy(games, (g) => g.maker)]
    .map(([handle, list]) => ({ handle, name: list[0].makerName, list, ...makerStats(list) }))
    .filter((m) => !q || `${m.handle} ${m.name}`.toLowerCase().includes(q))
    .sort((a, b) => b.ratings - a.ratings || b.games - a.games || a.handle.localeCompare(b.handle));
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(p ?? "") || 1));
  const shown = await Promise.all(all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(async (m) => ({ ...m, user: await getDoc<User>(`users/${m.handle}`) })));
  const href = (n: number) => `/makers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
  return (
    <div className="wrap page">
      <h1>Makers</h1>
      <p className="lead">The people behind the games. See what they&apos;ve made, or write to someone who&apos;s open to building together.</p>
      <form className="search" role="search"><label className="sr" htmlFor="mq">Search makers</label><input id="mq" name="q" type="search" defaultValue={q} placeholder="Search by name" /><button className="btn">Search</button></form>
      {!shown.length && <p>{q ? "Nobody by that name has published a game." : <>No makers yet. <Link href="/submit">Submit a game</Link> and be the first.</>}</p>}
      <ul className="makers">
        {shown.filter((m) => m.user && !m.user.banned).map((m) => (
          <li key={m.handle}>
            <Avatar user={m.user!} size={60} />
            <div>
              <h2><Link href={`/u/${m.handle}`}>{m.user!.name}</Link></h2>
              <p className="muted">{m.games} {m.games === 1 ? "game" : "games"}{m.ratings >= RATINGS_FROM && `, ${percent(m.loved)} love ${m.games === 1 ? "it" : "them"}`}</p>
              {m.user!.bio && <p className="clip2">{m.user!.bio}</p>}
              {m.user!.collab && <p><span className="badge">Open to building together</span></p>}
            </div>
          </li>
        ))}
      </ul>
      {pages > 1 && <nav className="row" aria-label="Pages">{page > 1 && <Link className="btn btn-secondary" href={href(page - 1)}>Previous</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link className="btn btn-secondary" href={href(page + 1)}>Next</Link>}</nav>}
    </div>
  );
}
