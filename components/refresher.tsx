"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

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

/** Loads the page again when someone comes back to its tab, such as after playing in another one. */
export function WhenBack() {
  const router = useRouter();
  useEffect(() => {
    const back = () => { if (!document.hidden) router.refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [router]);
  return null;
}
