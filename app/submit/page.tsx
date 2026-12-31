import type { Metadata } from "next";
import Link from "next/link";
import { GameForm } from "@/components/forms";
import { AgentSnippet } from "@/components/snippet";
import { getUser } from "@/lib/auth";
import { getGame, modelNames, publicGames } from "@/lib/games";
import { requestOrigin } from "@/lib/oauth";
import { canRemix } from "@/lib/remix";
import { newTicket } from "@/lib/ticket";

export const metadata: Metadata = { title: "Submit a game", description: "Share the game you made with Claude, ChatGPT or any other AI. Paste the code, upload a file or add a link." };

export default async function Submit({ searchParams }: { searchParams: Promise<{ remix?: string; idea?: string }> }) {
  const [user, { remix, idea }] = await Promise.all([getUser(), searchParams]);
  const original = remix ? await getGame(String(remix)) : null;
  const from = canRemix(original) ? original : null;
  const words = String(idea ?? "").slice(0, 600);
  const next = encodeURIComponent(from ? `/submit?${new URLSearchParams({ remix: from.slug, ...(words ? { idea: words } : {}) })}` : "/submit");
  return (
    <div className="wrap page narrow">
      <h1>{from ? "Publish your remix" : "Submit a game"}</h1>
      {from ? <p className="lead">Based on <Link href={`/games/${from.slug}`}>{from.title}</Link> by {from.makerName}, who is credited on your game&apos;s page.</p> : <p className="lead">Publish a game you made with Claude, ChatGPT or another AI. It&apos;s free, and people can play it right away.</p>}
      {user ? <>
        <AgentSnippet origin={await requestOrigin()} code={newTicket(user)} from={from ? { slug: from.slug, title: from.title } : undefined} />
        <h2 className="or">Or do it yourself</h2>
        <GameForm from={from ? { slug: from.slug, title: from.title, genre: from.genre, controls: from.controls, touch: from.touch, idea: words } : undefined} models={modelNames(await publicGames())} />
      </> : (
        <>
          <ul className="choices">
            <li><h2>Let your AI do it</h2><p>Copy one snippet, paste it where you made the game, and your AI publishes it for you.</p></li>
            <li><h2>Do it yourself</h2><p>Paste the code, upload an .html or .zip file, or link to a game that&apos;s already online.</p></li>
          </ul>
          <p>Either way you need a free account, so you can update your game and reply to reviews. It takes a username and a password.</p>
          <div className="row"><Link className="btn" href={`/signup?next=${next}`}>Create an account</Link><Link className="btn btn-secondary" href={`/login?next=${next}`}>Sign in</Link></div>
          <p>Haven&apos;t made a game yet? <Link href="/guides/your-first-game">Read how to make your first game with AI</Link>.</p>
        </>
      )}
    </div>
  );
}
