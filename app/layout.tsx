import "@fontsource-variable/inter/wght.css";
import "@fontsource/chakra-petch/latin-600.css";
import "@fontsource/chakra-petch/latin-ext-600.css";
import "@fontsource-variable/kode-mono/wght.css";
import "./globals.css";
import "./community.css";
import "./brand.css";
import "./shape.css";
import "./motion.css";
import "./menus.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Pulse } from "@/components/pulse";
import { Analytics } from "@vercel/analytics/next";
import { cookies } from "next/headers";
import { Bell, BookmarkSimple, BookOpen, ChartBar, Fire, Medal, Newspaper, PlugsConnected, Robot, Scroll, ShareNetwork, SquaresFour, Star, Toolbox, TrendUp, Trophy, UploadSimple, Users, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { queueCount } from "@/lib/queue";
import { SOCIAL } from "@/components/social";
import { Logo } from "@/components/logo";
import { GameCard } from "@/components/bits";
import { GenreIcon } from "@/components/icons";
import { Mega, PageFade, type Menu } from "@/components/mega";
import { ThemeToggle } from "@/components/theme";
import { EmailAsk } from "@/components/email-ask";
import { emailOn } from "@/lib/email";
import { getUser, isStaff } from "@/lib/auth";
import { publicGames } from "@/lib/games";
import { unreadCount } from "@/lib/messages";
import { unseenCount } from "@/lib/notes";
import { gameOfDay, getPicks } from "@/lib/picks";
import { genreHref } from "@/content/genres";
import { GENRES, HOME_TITLE, SITE, siteUrl } from "@/lib/site";
import { logOut } from "./account-actions";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: HOME_TITLE, template: `%s | ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, type: "website" },
  twitter: { card: "summary_large_image", creator: "@martinleblanc" },
};
/** What the visitor chose, or undefined to follow their device. */
const getTheme = async () => { const v = (await cookies()).get("theme")?.value; return v === "light" || v === "dark" ? v : undefined; };
const LIGHT = "#fcfaff", DARK = "#0b0a0d";
export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme();
  return { themeColor: theme ? (theme === "dark" ? DARK : LIGHT) : [{ media: "(prefers-color-scheme: light)", color: LIGHT }, { media: "(prefers-color-scheme: dark)", color: DARK }] };
}

/** The menus. A broken game list must never take the whole site down, so the featured game can be missing. */
async function menus(): Promise<Menu[]> {
  const day = await Promise.all([publicGames(), getPicks()]).then(([games, picks]) => gameOfDay(games, picks)).catch(() => undefined);
  return [
    { label: "Games", feature: day && <GameCard game={day} label="Game of the day" />, groups: [
      { title: "Find a game", items: [
        { href: "/games", label: "All games", icon: <SquaresFour weight="fill" />, text: "Search and filter everything" }, { href: "/games?sort=featured", label: "Featured", icon: <Star weight="fill" />, text: "Games we recommend" }, { href: "/games?sort=hot", label: "Trending", icon: <Fire weight="fill" />, text: "Most played right now" }, { href: "/games?sort=played", label: "Popular", icon: <TrendUp weight="fill" />, text: "Most played of all time" },
        { href: "/games?sort=top", label: "Top rated", icon: <Trophy weight="fill" />, text: "Best ratings from players" } ] },
      { title: "Genres", chips: true, items: GENRES.map((g) => ({ href: genreHref(g), label: g, icon: <GenreIcon genre={g} /> })) },
    ] },
    { label: "Developers", groups: [
      { title: "Publish your game", items: [
        { href: "/submit", label: "Submit a game", icon: <UploadSimple weight="fill" />, text: "Paste code, upload a file or add a link" }, { href: "/connect", label: "Publish from your AI app", icon: <PlugsConnected weight="fill" />, text: "Claude, ChatGPT, Codex, Cursor and more" }, { href: "/stats", label: "Your stats", icon: <ChartBar weight="fill" />, text: "Visits, plays and ratings of your games" }, { href: "/skills/new", label: "Share a skill", icon: <ShareNetwork weight="fill" />, text: "Help others make better games" } ] },
      { title: "Learn", items: [
        { href: "/guides", label: "Guides", icon: <BookOpen weight="fill" />, text: "From first idea to finished game" }, { href: "/skills", label: "Skills", icon: <Toolbox weight="fill" />, text: "Free downloads that teach your AI to make games" }, { href: "/rules", label: "Rules", icon: <Scroll weight="fill" />, text: "What you can publish here" } ] },
    ], feature: <div className="mega-tip"><strong>Never made a game?</strong><p>This guide shows you how to make one with AI, step by step. No coding needed.</p><Link className="btn btn-secondary btn-sm" href="/guides/your-first-game">Read the guide</Link></div> },
    { label: "Community", groups: [
      { title: "People", items: [
        { href: "/makers", label: "Makers", icon: <Users weight="fill" />, text: "See who made the games" }, { href: "/blog", label: "Blog", icon: <Newspaper weight="fill" />, text: "News and ideas" } ] },
      { title: "Charts", items: [
        { href: "/picks", label: "Game of the day", icon: <Medal weight="fill" />, text: "Today's pick and earlier ones" },
        { href: "/models", label: "Model leaderboard", icon: <Robot weight="fill" />, text: "Which AI makes the best games" } ] },
    ], feature: <div className="mega-tip rose"><strong>Rate games</strong><p>Your ratings decide which games are at the top and how the AI models rank.</p><Link className="btn btn-secondary btn-sm" href="/games?sort=new">Rate the newest games</Link></div> },
  ];
}

const FOOT: { title: string; links: [string, string][] }[] = [
  { title: "Games", links: [["All games", "/games"], ["Genres", "/genres"], ["Game of the day", "/picks"], ["Model leaderboard", "/models"], ["Makers", "/makers"]] },
  { title: "Developers", links: [["Submit a game", "/submit"], ["Publish from your AI app", "/connect"], ["Skills", "/skills"], ["Guides", "/guides"]] },
  { title: "Insert Token", links: [["About", "/about"], ["Blog", "/blog"], ["Weekly email", "/weekly"], ["Rules and privacy", "/rules"]] },
];

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const [unread, fresh, queue] = user ? await Promise.all([unreadCount(user.handle), unseenCount(user.handle), isStaff(user) ? queueCount() : 0]) : [0, 0, 0];
  return (
    <html lang="en" data-theme={await getTheme()} suppressHydrationWarning>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <div className="wrap top-in">
            <Link className="logo" href="/"><Logo /></Link>
            <Mega menus={await menus()} unread={user ? unread : null} account={<>{isStaff(user) && <Link href="/admin">Moderation{queue > 0 && ` (${queue})`}</Link>}{user && <Link href="/saved">Saved games</Link>}<Link href={user ? `/u/${user.handle}` : "/login"}>{user ? user.name : "Sign in"}</Link></>} theme={<ThemeToggle />} />
            <div className="top-user">
              <ThemeToggle />
              <Link className="account" href={user ? `/u/${user.handle}` : "/login"}>{user ? user.name : "Sign in"}</Link>
              {isStaff(user) && <Link className="bell" href="/admin" aria-label={queue ? `Moderation, ${queue} waiting` : "Moderation"} title="Moderation"><ShieldCheck weight="fill" aria-hidden />{queue > 0 && <span className="badge" aria-hidden="true">{queue > 9 ? "9+" : queue}</span>}</Link>}
              {user && <Link className="account to-saved" href="/saved" title="Saved games"><BookmarkSimple weight="fill" aria-hidden />Saved</Link>}
              {user && <Link className="bell" href="/notifications" aria-label={fresh ? `Notifications, ${fresh} new` : "Notifications"}><Bell weight="fill" aria-hidden />{fresh > 0 && <span className="badge" aria-hidden="true">{fresh > 9 ? "9+" : fresh}</span>}</Link>}
              <Link className="btn btn-sm" href="/submit">Submit a game</Link>
            </div>
          </div>
        </header>
        <main id="main"><PageFade>{children}</PageFade></main>
        <footer className="foot">
          <div className="wrap">
            <div className="foot-top"><Link className="foot-logo" href="/"><Logo /></Link><p>{SITE.tagline}. Free to play and free to publish.</p><Link className="btn btn-lg" href="/submit">Submit a game</Link></div>
            <nav aria-label="Footer">
              {FOOT.map((g) => <div key={g.title}><p className="foot-title">{g.title}</p><ul>{g.links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}{g.title === "Insert Token" && SOCIAL.map(({ name, href, Icon }) => <li key={href}><a className="foot-social" href={href} target="_blank" rel="noreferrer"><Icon weight="fill" aria-hidden />{name}</a></li>)}</ul></div>)}
              <div><p className="foot-title">Account</p><ul>{user ? <>
                <li><Link href={`/u/${user.handle}`}>Your profile</Link></li><li><Link href="/stats">Your stats</Link></li><li><Link href="/saved">Saved games</Link></li><li><Link href="/settings">Settings</Link></li>
                {isStaff(user) && <li><Link href="/admin">{user.admin ? "Admin" : "Moderation"}</Link></li>}
                <li><form action={logOut}><button className="link">Sign out</button></form></li>
              </> : <><li><Link href="/login">Sign in</Link></li><li><Link href="/signup">Create an account</Link></li></>}</ul></div>
            </nav>
          </div>
        </footer>
        {user && emailOn() && <EmailAsk ask={!user.email && !user.newEmail && !(await cookies()).has("noemail")} locked={!!user.password} />}
        <Analytics />
        <Pulse />
      </body>
    </html>
  );
}
