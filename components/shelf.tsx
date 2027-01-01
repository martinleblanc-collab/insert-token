"use client";
import Link from "next/link";
import { Fragment, useState, type ReactNode } from "react";

/** One grid of games with a tab for each way to sort them. A game can be under several tabs, so each card is sent once. */
export function Shelf({ tabs, cards }: { tabs: { label: string; href: string; games: string[] }[]; cards: Record<string, ReactNode> }) {
  const [at, setAt] = useState(0);
  return (
    <section className="shelf" aria-label="Games">
      <div className="shelf-top">
        <div className="shelf-tabs" role="tablist" aria-label="Sort games">
          {tabs.map((t, i) => <button key={t.label} type="button" role="tab" id={`tab-${i}`} aria-controls="shelf" aria-selected={i === at} onClick={() => setAt(i)}>{t.label}</button>)}
        </div>
        <Link href={tabs[at].href}>See all</Link>
      </div>
      <div key={at} id="shelf" role="tabpanel" aria-labelledby={`tab-${at}`} className="grid page-fade">{tabs[at].games.map((slug) => <Fragment key={slug}>{cards[slug]}</Fragment>)}</div>
    </section>
  );
}
