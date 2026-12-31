"use client";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BookmarkSimple } from "@phosphor-icons/react/dist/ssr";
import { setSaved } from "@/app/member-actions";

/** Saves a game for later. The same game can be on a page twice, so every button for it hears about a change. */
export function SaveToggle({ slug, title, saved, member, full }: { slug: string; title: string; saved: boolean; member: boolean; full?: boolean }) {
  const [on, setOn] = useState(saved);
  const [told, setTold] = useState(false);
  useEffect(() => { if (!told) return; const t = setTimeout(() => setTold(false), 5000); return () => clearTimeout(t); }, [told]);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => setOn(saved), [saved]);
  useEffect(() => {
    const hear = (e: Event) => { const d = (e as CustomEvent<{ slug: string; on: boolean }>).detail; if (d.slug === slug) setOn(d.on); };
    addEventListener("game-saved", hear);
    return () => removeEventListener("game-saved", hear);
  }, [slug]);
  const tell = (v: boolean) => dispatchEvent(new CustomEvent("game-saved", { detail: { slug, on: v } }));
  const flip = () => {
    if (!member) return router.push(`/login?next=${encodeURIComponent(path)}`);
    const next = !on;
    tell(next);
    setTold(next);
    setSaved(slug, next).catch(() => tell(!next));
  };
  const label = on ? "Remove from saved games" : "Save for later";
  return (
    <><button type="button" className={full ? "btn btn-secondary" : "save"} aria-pressed={on} aria-label={`${label}: ${title}`} title={label} onClick={flip}>
      <BookmarkSimple weight={on ? "fill" : "bold"} aria-hidden />{full && (on ? "Saved" : "Save")}
    </button>
    {told && createPortal(<p className="toast" role="status"><BookmarkSimple weight="fill" aria-hidden />{title} is saved<Link href="/saved" onClick={() => setTold(false)}>See saved games</Link></p>, document.body)}</>
  );
}
