import Link from "next/link";
import { PlugsConnected, UploadSimple } from "@phosphor-icons/react/dist/ssr";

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

export function AgentPanel() {
  return (
    <section className="agent">
      <div>
        <h2>Made a game with AI? Publish it here</h2>
        <p>It&apos;s free, and people can play it right away. Paste the code yourself, or let your AI publish it for you.</p>
        <div className="row"><Link className="btn" href="/submit"><UploadSimple weight="bold" aria-hidden />Submit a game</Link><Link className="btn btn-secondary" href="/connect"><PlugsConnected weight="fill" aria-hidden />Connect your AI</Link></div>
      </div>
      <AgentChat />
    </section>
  );
}
