"use client";
import type { ReactNode } from "react";
import { ArrowSquareOut, Play } from "@phosphor-icons/react/dist/ssr";
import { countPlay } from "@/app/actions";
import { hostOf } from "@/lib/site";
import { tellPlayed } from "./played";
import { playSound, readySound } from "./sound";

type Playable = { slug: string; title: string; kind: string; url?: string };

/** Every Play button. It opens the game in a new tab: here on the site, or on the developer's own site, which it says. */
export function PlayButton({ game, className = "btn", full, children }: { game: Playable; className?: string; full?: boolean; children?: ReactNode }) {
  const away = game.kind === "link" && game.url;
  const count = () => {
    try { if (sessionStorage.getItem(`played:${game.slug}`)) return; sessionStorage.setItem(`played:${game.slug}`, "1"); } catch {}
    tellPlayed(game.slug, false);
    void countPlay(game.slug).then(() => tellPlayed(game.slug, true)).catch(() => {});
  };
  return (
    <a className={className} href={away || `/play/${game.slug}`} target="_blank" rel={away ? "noopener noreferrer nofollow ugc" : "noopener"} onPointerEnter={readySound} onClick={() => { playSound(); if (away) count(); }}
      aria-label={`Play ${game.title}${away ? ` on ${hostOf(game.url)}` : ""}, opens in a new tab`}>
      {children ?? <><Play weight="fill" aria-hidden />{full ? "Play game" : "Play"}{away && <ArrowSquareOut weight="bold" aria-hidden />}</>}
    </a>
  );
}
