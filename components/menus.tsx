import type { ReactNode } from "react";
import Link from "next/link";
import { BookOpen, ChartBar, Fire, Medal, Newspaper, PlugsConnected, Robot, Scroll, ShareNetwork, SquaresFour, Star, Toolbox, TrendUp, Trophy, UploadSimple, Users } from "@phosphor-icons/react/dist/ssr";
import { GENRES, genreHref } from "@/lib/site";
import { GenreIcon } from "./icons";

type Item = { href: string; label: string; text?: string; icon?: ReactNode };
export type Menu = { label: string; groups: { title: string; items: Item[]; chips?: boolean }[]; feature?: ReactNode };

/** What's in the menus. It's part of the script that every page shares, so pages don't have to carry the icons themselves. The first menu also gets the game of the day. */
export const MENUS: Menu[] = [
  { label: "Games", groups: [
    { title: "Find a game", items: [
      { href: "/games", label: "All games", icon: <SquaresFour weight="fill" />, text: "Search and filter everything" }, { href: "/games?sort=featured", label: "Featured", icon: <Star weight="fill" />, text: "Games we recommend" }, { href: "/games?sort=hot", label: "Trending", icon: <Fire weight="fill" />, text: "Most played right now" }, { href: "/games?sort=played", label: "Popular", icon: <TrendUp weight="fill" />, text: "Most played of all time" },
      { href: "/games?sort=top", label: "Top rated", icon: <Trophy weight="fill" />, text: "Best ratings from players" } ] },
    { title: "Genres", chips: true, items: GENRES.map((g) => ({ href: genreHref(g), label: g, icon: <GenreIcon genre={g} /> })) },
  ] },
  { label: "Developers", groups: [
    { title: "Publish your game", items: [
      { href: "/submit", label: "Submit a game", icon: <UploadSimple weight="fill" />, text: "Free hosting, or link to your own site" }, { href: "/connect", label: "Publish from your AI app", icon: <PlugsConnected weight="fill" />, text: "Claude, ChatGPT, Codex, Cursor and more" }, { href: "/stats", label: "Your stats", icon: <ChartBar weight="fill" />, text: "How people find and play your games" }, { href: "/skills/new", label: "Share a skill", icon: <ShareNetwork weight="fill" />, text: "Help others make better games" } ] },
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
