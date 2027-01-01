import Link from "next/link";
import { Copy } from "@phosphor-icons/react/dist/ssr";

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

/** The snippet, shortened. The whole one is on the submit page. The classes color it: n for numbers, c for the command, f for flags, s for text in quotes. */
const Snippet = () => (
  <pre className="agent-code">
    <b>Publish our game on Insert Token.</b>{"\n\n"}
    <i className="n">1.</i> Make it one HTML file, or use its{"\n"}   link if it&apos;s already online.{"\n"}
    <i className="n">2.</i> Make screenshots and a video.{"\n"}
    <i className="n">3.</i> Write a title and a description.{"\n"}
    <i className="n">4.</i> Wait for my OK, then send it.{"\n\n"}
    <i className="c">curl</i> inserttoken.games/publish <i className="f">\</i>{"\n  "}
    <i className="f">-F</i> <i className="s">&quot;file=@game.html&quot;</i> <i className="f">\</i>{"\n  "}
    <i className="f">-F</i> <i className="s">&quot;title=...&quot;</i>
  </pre>
);

/** The front page panel: one message on the left, the snippet on the right. Dark in both themes. */
export function AgentPanel() {
  return (
    <section className="agent-big">
      <div className="agent-say">
        <h2>Let your AI publish your game</h2>
        <p>Paste this snippet into Claude Code, Codex or Cursor. Your AI does the rest and asks you before it sends. We host the game for free.</p>
        <div className="row"><Link className="btn btn-lg" href="/submit"><Copy weight="fill" aria-hidden />Get the snippet</Link></div>
        <p className="agent-form">Or <Link href="/submit">fill in the form yourself</Link>.</p>
      </div>
      <Snippet />
    </section>
  );
}
