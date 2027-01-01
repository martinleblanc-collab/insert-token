import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { ArrowsClockwise, ChartBar, ImageSquare } from "@phosphor-icons/react/dist/ssr";
import { GameForm } from "@/components/game-form";
import { AgentSnippet } from "@/components/snippet";
import { getUser } from "@/lib/auth";
import { allGames, getGame, modelNames, publicGames } from "@/lib/games";
import { requestOrigin } from "@/lib/oauth";
import { canRemix } from "@/lib/remix";
import { newTicket } from "@/lib/ticket";

export const metadata = pageMeta({ title: "Submit a game", description: "Free hosting for the game you made with Claude, ChatGPT or any other AI. Paste the code, upload a file or add a link.", path: "/submit" });

export default async function Submit({ searchParams }: { searchParams: Promise<{ remix?: string; idea?: string }> }) {
  const [user, { remix, idea }] = await Promise.all([getUser(), searchParams]);
  const original = remix ? await getGame(String(remix)) : null;
  const from = canRemix(original) ? original : null;
  const words = String(idea ?? "").slice(0, 600);
  const mine = user && !from ? (await allGames()).filter((g) => g.maker === user.handle).sort((a, b) => b.updated - a.updated) : [];
  const next = encodeURIComponent(from ? `/submit?${new URLSearchParams({ remix: from.slug, ...(words ? { idea: words } : {}) })}` : "/submit");
  return (
    <div className="wrap page narrow">
      <h1>{from ? "Publish your remix" : "Submit a game"}</h1>
      {from ? <p className="lead">Based on <Link href={`/games/${from.slug}`}>{from.title}</Link> by {from.makerName}, who is credited on your game&apos;s page.</p> : <p className="lead">Publish a game you made with Claude, ChatGPT or another AI. We host it for free, so you don&apos;t need a website. Already have one? Add a link instead. Either way you get free stats: play time, errors and how far people get. A moderator looks at every new game before it&apos;s public.</p>}
      {user?.admin && !from && <p className="note">Found someone else&apos;s game on X? <Link href="/admin/from-x">Add it from the post</Link>.</p>}
      {mine.length > 0 && (
        <section className="own-games">
          <h2>Update a game you&apos;ve published</h2>
          <ul>{mine.map((g) => (
            <li key={g.slug}><Link href={`/games/${g.slug}`}><strong>{g.title}</strong></Link>{g.review && <span className="badge">{{ waiting: "Under review", changes: "Changes needed", rejected: "Turned down" }[g.review.state]}</span>}<div className="row">
              <Link className="btn btn-secondary btn-sm" href={`/games/${g.slug}/stats`}><ChartBar weight="fill" aria-hidden />Stats</Link>
              <Link className="btn btn-secondary btn-sm" href={`/games/${g.slug}/edit#media`}><ImageSquare weight="fill" aria-hidden />Add images and video</Link>
              <Link className="btn btn-secondary btn-sm" href={`/games/${g.slug}/edit`}><ArrowsClockwise weight="bold" aria-hidden />Update the game</Link>
            </div></li>
          ))}</ul>
        </section>
      )}
      {user ? <>
        <AgentSnippet origin={await requestOrigin()} code={newTicket(user)} from={from ? { slug: from.slug, title: from.title } : undefined} />
        <h2 className="or">Or do it yourself</h2>
        <GameForm from={from ? { slug: from.slug, title: from.title, genre: from.genre, controls: from.controls, touch: from.touch, idea: words } : undefined} models={modelNames(await publicGames())} />
      </> : (
        <>
          <ul className="choices">
            <li><h2>Let your AI do it</h2><p>Copy one snippet, paste it where you made the game, and your AI publishes it for you.</p></li>
            <li><h2>Do it yourself</h2><p>Paste the code, or upload an .html or .zip file, and we host it. Or link to a game that&apos;s already online.</p></li>
          </ul>
          <p>Either way you need a free account, so you can update your game and reply to reviews. It takes a username and a password.</p>
          <div className="row"><Link className="btn" href={`/signup?next=${next}`}>Create an account</Link><Link className="btn btn-secondary" href={`/login?next=${next}`}>Sign in</Link></div>
          <p>Haven&apos;t made a game yet? <Link href="/guides/your-first-game">Read how to make your first game with AI</Link>.</p>
        </>
      )}
    </div>
  );
}
