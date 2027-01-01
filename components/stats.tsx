"use client";
import { useEffect, useState, type KeyboardEvent, type PointerEvent } from "react";

/** Tells the server that someone opened a game's page. */
export function Visit({ slug }: { slug: string }) {
  useEffect(() => {
    // Someone who clicked their way here from another page on this site came from this site.
    const first = performance.getEntriesByType("navigation")[0]?.name;
    let landed = false;
    try { landed = !!first && new URL(first).pathname === location.pathname; } catch {}
    navigator.sendBeacon("/visit", `${slug}\n${landed ? document.referrer.slice(0, 2000) : "site"}`);
  }, [slug]);
  return null;
}

const name = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** One bar a day. Point at a day, or use the arrow keys, to read its number. */
export function Bars({ title, unit, days }: { title: string; unit: [string, string]; days: { day: string; n: number }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(1, ...days.map((d) => d.n)), total = days.reduce((n, d) => n + d.n, 0);
  const say = (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? unit[0] : unit[1]}`;
  const point = (e: PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - b.left) / b.width) * days.length)))); };
  const keys = (e: KeyboardEvent) => { const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (step) { e.preventDefault(); setAt((i) => Math.max(0, Math.min(days.length - 1, (i ?? days.length) + step))); } };
  return (
    <figure className="bars">
      <figcaption><strong>{title}</strong><span aria-live="polite">{at === null ? say(total) : `${name(days[at].day)}: ${say(days[at].n)}`}</span></figcaption>
      <div className={`bars-plot${days.length > 40 ? " is-tight" : ""}`} role="group" tabIndex={0} aria-label={`${title}, one bar a day. Use the left and right arrow keys to read each day.`} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(null)} onKeyDown={keys} onBlur={() => setAt(null)}>
        <span className="bars-top" aria-hidden="true">{top.toLocaleString("en-GB")}</span>
        {days.map((d, i) => <i key={d.day} className={i === at ? "on" : undefined}><b style={{ height: `${(d.n / top) * 100}%` }} /></i>)}
      </div>
      <div className="bars-ends" aria-hidden="true"><span>{name(days[0].day)}</span><span>Today</span></div>
    </figure>
  );
}
