"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowClockwise, ArrowLeft, ArrowsOut, Star } from "@phosphor-icons/react/dist/ssr";
import { countPlay } from "@/app/actions";

const MAX_SAVE = 200_000;

/** The game in a tab of its own, with one slim bar on top. */
export function Player({ slug, title, src }: { slug: string; title: string; src: string }) {
  const [name, setName] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [canFill, setCanFill] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ompSave = {};
    try { ompSave = JSON.parse(localStorage.getItem(`save:${slug}`) ?? "{}"); } catch {}
    // Games read the window size once, when they start. Wait until the browser has drawn the page, or they can read 0.
    let timer = 0;
    const id = requestAnimationFrame(() => { timer = window.setTimeout(() => setName(JSON.stringify({ ompSave })), 50); });
    return () => { cancelAnimationFrame(id); clearTimeout(timer); };
  }, [slug, round]);
  useEffect(() => {
    setCanFill(!!document.fullscreenEnabled);
    // Opening a game isn't playing it. It counts after ten seconds in view.
    let left = 10;
    const clock = setInterval(() => {
      if (document.hidden || --left > 0) return;
      clearInterval(clock);
      try { if (sessionStorage.getItem(`played:${slug}`)) return; sessionStorage.setItem(`played:${slug}`, "1"); } catch {}
      void countPlay(slug).catch(() => {});
    }, 1000);
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || e.data?.omp !== "save") return;
      try {
        const s = JSON.stringify(e.data.data);
        if (s.length <= MAX_SAVE) localStorage.setItem(`save:${slug}`, s);
      } catch {}
    };
    addEventListener("message", onMessage);
    return () => { removeEventListener("message", onMessage); clearInterval(clock); };
  }, [slug]);

  return (
    <div className="play-page">
      <div className="play-bar">
        <Link href={`/games/${slug}`}><ArrowLeft weight="bold" aria-hidden /><strong>{title}</strong></Link>
        <Link className="btn btn-secondary btn-sm" href={`/games/${slug}#reviews`}><Star weight="fill" aria-hidden />Rate</Link>
        <button className="btn btn-secondary btn-sm" aria-label="Restart" onClick={() => { setName(null); setRound(round + 1); }}><ArrowClockwise weight="bold" aria-hidden /><span>Restart</span></button>
        {canFill && <button className="btn btn-secondary btn-sm" aria-label="Full screen" onClick={() => { stage.current?.requestFullscreen().catch(() => {}); frame.current?.focus(); }}><ArrowsOut weight="bold" aria-hidden /><span>Full screen</span></button>}
      </div>
      <div ref={stage} className="play-stage">
        {name !== null && <iframe key={round} ref={frame} name={name} src={src} title={title} allow="fullscreen; autoplay; gamepad"
          sandbox="allow-scripts allow-forms allow-pointer-lock allow-orientation-lock allow-modals" onLoad={() => frame.current?.focus()} />}
      </div>
    </div>
  );
}
