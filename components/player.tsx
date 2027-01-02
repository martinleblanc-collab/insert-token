"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowClockwise, ArrowLeft, ArrowsOut, Heart, X } from "@phosphor-icons/react/dist/ssr";
import { countPlay } from "@/app/actions";
import { tellPlayed } from "./played";

const MAX_SAVE = 200_000;

/** The game in a tab of its own, with one slim bar on top. `panel` slides in over it. `ask`: they can rate it and haven't. */
export function Player({ slug, title, src, panel, ask }: { slug: string; title: string; src: string; panel: ReactNode; ask: boolean }) {
  const [open, setOpen] = useState(false), [nudge, setNudge] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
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
      void countPlay(slug).then(() => tellPlayed(slug, true)).catch(() => {});
    }, 1000);
    // For the developer's stats: how long a session is, how far it gets and what breaks. See lib/sessions.ts.
    let total = 0, was = 0, fresh = 1, load: number | undefined, steps: string[] = [], errors: string[] = [];
    const seen = new Set<string>();
    const hear = (m: { omp?: string; text?: string; ms?: number } | null) => {
      if (m?.omp === "loaded") load ??= Number(m.ms) || undefined;
      const text = String(m?.text ?? "").trim().slice(0, m?.omp === "step" ? 40 : 200), list = m?.omp === "step" ? steps : m?.omp === "error" ? errors : null;
      if (!list || !text || seen.has(m!.omp + text) || list.length >= (list === steps ? 30 : 5)) return;
      seen.add(m!.omp + text);
      list.push(text);
    };
    const tell = () => {
      if (!fresh && total === was && !steps.length && !errors.length) return;
      navigator.sendBeacon(`/session/${slug}`, JSON.stringify({ n: fresh, t: total, w: was, l: load, s: steps, e: errors }));
      fresh = 0; was = total; load = undefined; steps = []; errors = [];
    };
    const away = () => { if (document.hidden) tell(); };
    const ticks = setInterval(() => { if (!document.hidden) total++; }, 1000);
    document.addEventListener("visibilitychange", away);
    addEventListener("pagehide", tell);
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      if (e.data?.omp !== "save") return hear(e.data);
      try {
        const s = JSON.stringify(e.data.data);
        if (s.length <= MAX_SAVE) localStorage.setItem(`save:${slug}`, s);
      } catch {}
    };
    addEventListener("message", onMessage);
    return () => { removeEventListener("message", onMessage); clearInterval(clock); clearInterval(ticks); document.removeEventListener("visibilitychange", away); removeEventListener("pagehide", tell); tell(); };
  }, [slug]);

  useEffect(() => {
    if (!open) return;
    setNudge(false);
    close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open]);
  // A small dot after a minute of playing. Nothing pops up over the game by itself.
  useEffect(() => {
    if (!ask) return setNudge(false);
    let left = 60;
    const clock = setInterval(() => { if (!document.hidden && --left === 0) { setNudge(true); clearInterval(clock); } }, 1000);
    return () => clearInterval(clock);
  }, [ask]);
  const shut = () => { setOpen(false); frame.current?.focus(); };
  const opener = (name: string, full?: boolean) => <button type="button" className={name} aria-haspopup="dialog" aria-expanded={open} aria-label={nudge ? "Rate this game and more" : "Rate, save and share"} onClick={() => setOpen(true)}><Heart weight="fill" aria-hidden />{full && <b>Rate</b>}{nudge && <i aria-hidden="true" />}</button>;

  return (
    <div className="play-page">
      <div className="play-bar">
        <Link href={`/games/${slug}`}><ArrowLeft weight="bold" aria-hidden /><strong>{title}</strong></Link>
        {opener("btn btn-secondary btn-sm play-rate", true)}
        <button className="btn btn-secondary btn-sm" aria-label="Restart" onClick={() => { setName(null); setRound(round + 1); }}><ArrowClockwise weight="bold" aria-hidden /><span>Restart</span></button>
        {canFill && <button className="btn btn-secondary btn-sm" aria-label="Full screen" onClick={() => { stage.current?.requestFullscreen().catch(() => {}); frame.current?.focus(); }}><ArrowsOut weight="bold" aria-hidden /><span>Full screen</span></button>}
      </div>
      <div ref={stage} className="play-stage">
        {name !== null && <iframe key={round} ref={frame} name={name} src={src} title={title} allow="fullscreen; autoplay; gamepad"
          sandbox="allow-scripts allow-forms allow-pointer-lock allow-orientation-lock allow-modals" onLoad={() => frame.current?.focus()} />}
        {opener("play-float")}
        <div className="play-shade" hidden={!open} onClick={shut} />
        <div className="play-panel" role="dialog" aria-modal="true" aria-label={title} hidden={!open}>
          <div className="play-panel-top"><strong>{title}</strong><button ref={close} type="button" className="theme" aria-label="Back to the game" onClick={shut}><X weight="bold" aria-hidden /></button></div>
          {panel}
        </div>
      </div>
    </div>
  );
}
