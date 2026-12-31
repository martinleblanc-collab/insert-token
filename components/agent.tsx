import Link from "next/link";
import { CheckCircle, PlugsConnected, UploadSimple } from "@phosphor-icons/react/dist/ssr";

/** What publishing from a chat looks like. */
export function AgentChat() {
  return (
    <ul className="chat" aria-label="Example of publishing from a chat">
      <li className="mine"><p>Publish this game on Insert Token</p></li>
      <li><p>I&apos;ll call it <strong>Pancake Tower</strong>, in Arcade, described as “Stack pancakes as high as you can.” OK?</p></li>
      <li className="mine"><p>Yes, go</p></li>
      <li><p>It&apos;s live, and anyone can play it now.</p></li>
    </ul>
  );
}

/** The front page panel. The chat ends with the game itself, so people see what they get. */
export function AgentPanel() {
  return (
    <section className="agent-big">
      <div className="agent-say">
        <h2>Tell your AI to publish your game</h2>
        <p>It fills in the details, asks you first and puts the game online. Or paste the code yourself. Both are free.</p>
        <div className="row"><Link className="btn btn-lg" href="/submit"><UploadSimple weight="bold" aria-hidden />Submit a game</Link><Link className="btn btn-lg btn-line" href="/connect"><PlugsConnected weight="fill" aria-hidden />Connect your AI</Link></div>
      </div>
      <div className="agent-show">
        <p className="agent-ask">Publish this game on Insert Token</p>
        <Link className="agent-game" href="/games/pancake-tower">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/house/pancake-tower/2.jpg" alt="" width={1280} height={720} loading="lazy" />
          <span className="agent-live"><CheckCircle weight="fill" aria-hidden />Your game is live</span>
          <strong>Pancake Tower</strong><span>Stack pancakes as high as you can.</span>
        </Link>
      </div>
    </section>
  );
}
