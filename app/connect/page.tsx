import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { AgentChat } from "@/components/agent";
import { ConnectApps } from "@/components/connect";
import { requestOrigin } from "@/lib/oauth";
import { SITE } from "@/lib/site";

export const metadata = pageMeta({ title: "Publish from your AI app", description: "Connect Claude, ChatGPT or a coding agent to Insert Token, then publish and update your game by asking for it.", path: "/connect" });

export default async function Connect() {
  const url = `${await requestOrigin()}/mcp`;
  return (
    <div className="wrap page narrow">
      <h1>Publish from your AI app</h1>
      <p className="lead">Connect {SITE.name} once. After that you say “publish this game”, and your AI does the rest.</p>
      <p className="note">Only publishing one game? <Link href="/submit">Copy the snippet on the submit page</Link> instead. There&apos;s nothing to set up.</p>
      <ol className="steps">
        <li>
          <h2>Add {SITE.name} to your AI</h2>
          <ConnectApps url={url} />
        </li>
        <li>
          <h2>Sign in and choose Allow</h2>
          <p>A page from {SITE.name} opens. Sign in, or create a free account there. Your AI never sees your password.</p>
        </li>
        <li>
          <h2>Ask it to publish</h2>
          <p>Do it in the chat where you made the game. Your AI should show you the title and description before anything goes public.</p>
          <div className="agent"><AgentChat /></div>
        </li>
      </ol>
      <section>
        <h2>What else you can say</h2>
        <ul className="bullets">
          <li>“Update my game with this new version.”</li>
          <li>“Read the reviews of my game and suggest three fixes.”</li>
          <li>“Find a puzzle game on {SITE.name} and remix it with a space theme.”</li>
        </ul>
        <p>This works for games in a single HTML file. For a zip with images or sound, use the <Link href="/submit">submit page</Link>.</p>
      </section>
    </div>
  );
}
