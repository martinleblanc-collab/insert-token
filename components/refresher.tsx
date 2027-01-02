"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { onPlayed } from "./played";

/** Checks for new messages while the page is visible, and keeps the newest one in view. */
export function Refresher({ seconds, toEnd }: { seconds: number; toEnd?: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  useEffect(() => { if (toEnd) document.getElementById("end")?.scrollIntoView({ block: "center" }); }, [toEnd]);
  return null;
}

/** The rating buttons on a game's page. They open as soon as the play counts, without loading the page again. */
export function RateGate({ slug, open, locked, children }: { slug: string; open: boolean; locked: ReactNode; children: ReactNode }) {
  const router = useRouter(), [played, setPlayed] = useState(false);
  useEffect(() => {
    if (open) return;
    const stop = onPlayed((p) => { if (p.slug !== slug) return; setPlayed(true); if (p.saved) router.refresh(); });
    const back = () => { if (!document.hidden) router.refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => { stop(); document.removeEventListener("visibilitychange", back); };
  }, [router, slug, open]);
  return open || played ? children : locked;
}
