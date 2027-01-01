"use client";
import { useState } from "react";
import { ShareNetwork } from "@phosphor-icons/react/dist/ssr";

/** The phone's own share menu where there is one, otherwise it copies the link. */
export function ShareButton({ title, path }: { title: string; path: string }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = location.origin + path;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return void navigator.share({ title, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); }, () => {});
  };
  return <button type="button" className="btn btn-secondary" onClick={share}><ShareNetwork weight="fill" aria-hidden /><span aria-live="polite">{done ? "Link copied" : "Share"}</span></button>;
}
