"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CaretLeft, CaretRight, Pause, Play } from "@phosphor-icons/react/dist/ssr";
import { mediaUrl, picture } from "@/lib/site";
import { embedOf } from "@/lib/video";

type Item = { kind: "clip" | "video" | "shot"; src: string; label: string };

/** The developer's video and screenshots. The game itself never runs here: it opens from the Play button. */
export function Gallery({ slug, title, cover, shots, clip, video }: { slug: string; title: string; cover: ReactNode; shots: string[]; clip?: string; video?: string }) {
  const embed = embedOf(video);
  const items: Item[] = [
    ...(clip ? [{ kind: "clip" as const, src: mediaUrl("v", slug, clip), label: "Gameplay video" }] : []),
    ...shots.map((id, i) => ({ kind: "shot" as const, src: mediaUrl("s", slug, id), label: `Screenshot ${i + 1}` })),
    ...(embed ? [{ kind: "video" as const, src: embed, label: "Trailer" }] : []),
  ];
  const [at, setAt] = useState(0);
  const film = useRef<HTMLVideoElement>(null), [playing, setPlaying] = useState(false);
  const flip = () => { const v = film.current; if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); } };
  const now = items[Math.min(at, items.length - 1)];
  const go = (step: number) => setAt((n) => (n + step + items.length) % items.length);
  useEffect(() => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) film.current?.play().catch(() => {}); }, [now?.src]);
  if (!now) return <div className="gallery"><div className="gallery-main">{cover}</div></div>;
  return (
    <div className="gallery" onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
      <div className="gallery-main">
        {now.kind === "clip" ? <video key={now.src} ref={film} src={now.src} aria-label={`Gameplay video of ${title}`} muted loop playsInline preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onClick={flip} poster={shots[0] ? `${mediaUrl("s", slug, shots[0])}?w=960` : undefined} />
          : now.kind === "video" ? <iframe key={now.src} src={now.src} title={`Trailer of ${title}`} allow="autoplay; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />
          // eslint-disable-next-line @next/next/no-img-element
          : <img key={now.src} className="page-fade" {...picture(now.src, "(max-width: 40rem) 66vw, (max-width: 56rem) 100vw, 45rem")} alt={`${now.label} of ${title}`} fetchPriority={at ? undefined : "high"} />}
        {now.kind === "clip" && <button type="button" className="gallery-go is-pause" aria-label={playing ? "Pause the video" : "Play the video"} onClick={flip}>{playing ? <Pause weight="fill" aria-hidden /> : <Play weight="fill" aria-hidden />}</button>}
        {items.length > 1 && <>
          <button type="button" className="gallery-go" aria-label="Previous" onClick={() => go(-1)}><CaretLeft weight="bold" aria-hidden /></button>
          <button type="button" className="gallery-go is-next" aria-label="Next" onClick={() => go(1)}><CaretRight weight="bold" aria-hidden /></button>
        </>}
      </div>
      {items.length > 1 && <div className="gallery-row">{items.map((it, i) => (
        <button key={it.src} type="button" aria-pressed={it === now} aria-label={it.label} onClick={() => setAt(i)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {it.kind === "shot" ? <img src={`${it.src}?w=240`} alt="" loading="lazy" /> : <span className="gallery-video">{shots[0] ? <img src={`${mediaUrl("s", slug, shots[0])}?w=240`} alt="" loading="lazy" /> : it.kind === "clip" && <video src={`${it.src}#t=0.5`} muted playsInline preload="metadata" />}<b><Play weight="fill" aria-hidden />{it.kind === "clip" ? "Video" : "Trailer"}</b></span>}
        </button>
      ))}</div>}
    </div>
  );
}

/** On a computer, a card plays the gameplay video while the mouse is on it. */
export function CardClip({ src }: { src: string }) {
  const [on, setOn] = useState(false);
  const spot = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const card = spot.current?.closest(".card, .spot");
    if (!card || !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const start = () => setOn(true), stop = () => setOn(false);
    card.addEventListener("pointerenter", start); card.addEventListener("pointerleave", stop);
    return () => { card.removeEventListener("pointerenter", start); card.removeEventListener("pointerleave", stop); };
  }, []);
  return <span ref={spot} className="card-clip" aria-hidden="true">{on && <video src={src} autoPlay muted loop playsInline />}</span>;
}
