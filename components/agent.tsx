import Link from "next/link";
import { Check, Copy } from "@phosphor-icons/react/dist/ssr";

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

/** The front page panel: what you say, what your AI does, and that it asks first. Violet is only on the button. */
export function AgentPanel() {
  return (
    <section className="agent-big">
      <div className="agent-say">
        <h2>Let your AI publish your game</h2>
        <p>Paste one snippet into Claude Code, Codex or Cursor. It prepares everything and asks you before it sends.</p>
        <div className="row"><Link className="btn btn-lg" href="/submit"><Copy weight="fill" aria-hidden />Get the snippet</Link></div>
        <p className="agent-alt">Using a chat app? <Link href="/connect">Connect it once</Link>.</p>
      </div>
      <div className="agent-show">
        <dl>
          <dt>You</dt><dd className="agent-ask">Publish this game on Insert Token</dd>
          <dt>Your AI</dt>
          <dd><ul>{["Tested the game", "Made screenshots and a video", "Wrote the title and description"].map((t) => <li key={t}><Check weight="bold" aria-hidden />{t}</li>)}</ul><p>Everything is ready. Shall I send it?</p></dd>
          <dt>You</dt><dd className="agent-ask">Yes, send it</dd>
        </dl>
      </div>
    </section>
  );
}
