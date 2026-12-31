import Link from "next/link";
import { PlugsConnected, UploadSimple } from "@phosphor-icons/react/dist/ssr";
import type { Game } from "@/lib/games";
import { Cover } from "./cover";

/** What publishing from a chat looks like. */
export function AgentChat() {
  return (
    <ul className="chat" aria-label="Example of publishing from a chat">
      <li className="mine"><p>Publish this game on Insert Token</p></li>
      <li><p>I&apos;ll call it <strong>Pancake Tower</strong>, in Arcade, described as “Stack pancakes as high as you can.” OK?</p></li>
      <li className="mine"><p>Yes, go</p></li>
      <li><p>Sent. A moderator looks at it, and you&apos;ll hear when it&apos;s public.</p></li>
    </ul>
  );
}

/** The front page panel. The chat ends with a real game from the site, so people see what they get. */
export function AgentPanel({ game }: { game: Game }) {
  return (
    <section className="agent-big">
      <div className="agent-say">
        <h2>Tell your AI to publish your game</h2>
        <p>It fills in the details, makes the screenshots and asks you before it sends anything. Or paste the code yourself. Both are free.</p>
        <div className="row"><Link className="btn btn-lg" href="/submit"><UploadSimple weight="bold" aria-hidden />Submit a game</Link><Link className="btn btn-lg btn-secondary" href="/connect"><PlugsConnected weight="fill" aria-hidden />Connect your AI</Link></div>
      </div>
      <div className="agent-show">
        <p className="agent-ask">Publish this game on Insert Token</p>
        <Link className="agent-game" href={`/games/${game.slug}`}><Cover game={game} /><strong>{game.title}</strong><span>{game.tagline}</span></Link>
      </div>
    </section>
  );
}
