import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { SocialButtons } from "@/components/social";

export const metadata = pageMeta({ title: "About", description: "Insert Token is a free place to play, rate and publish browser games made with AI. Read why it exists and who makes it.", path: "/about" });

export default function About() {
  return (
    <div className="wrap page article"><article className="prose">
      <h1>About Insert Token</h1>
      <p className="lead">Insert Token is a free place to play, rate and publish browser games made with AI. We host the games too, so you don&apos;t need a website.</p>
      <h2>Why it exists</h2>
      <p>With tools like Claude and ChatGPT, anyone with an idea can make a game. But most of those games end up as a link in a chat that few people ever open. Here they get a page of their own, players, and feedback that makes the next version better.</p>
      <h2>What you can do here</h2>
      <ul>
        <li><Link href="/games">Play games</Link> in your browser. You don&apos;t need an account.</li>
        <li>Rate and review games, and save the ones you want to come back to.</li>
        <li><Link href="/submit">Publish your own game</Link> by pasting its code, uploading a file or adding a link, or let your AI do it for you. A moderator looks at it before it&apos;s public.</li>
        <li>See <Link href="/guides/game-stats">how people play your game</Link>, answer reviews and send new versions.</li>
        <li>Follow developers and get told about their new games.</li>
        <li>Remix a game when its developer allows it.</li>
        <li>Learn how to make one with <Link href="/guides">guides</Link> and <Link href="/skills">skills for your AI</Link>.</li>
      </ul>
      <h2>Who owns the games</h2>
      <p>The people who made them. You keep all rights to your game, and you can delete it whenever you want. Read the <Link href="/rules">rules and privacy</Link>.</p>
      <h2>Who makes Insert Token</h2>
      <p>Insert Token is made by Martin LeBlanc. Follow him for news about the site, or write to him with ideas and questions.</p>
      <SocialButtons />
    </article></div>
  );
}
