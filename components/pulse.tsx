"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Tells the server which page someone opened, and on the first one which site they came from. */
export function Pulse() {
  const path = usePathname(), first = useRef(true);
  useEffect(() => {
    const from = first.current ? new URLSearchParams(location.search).get("utm_source")?.slice(0, 40) : "";
    navigator.sendBeacon("/visit", `@${path}\n${first.current ? document.referrer.slice(0, 2000) : "site"}\n${from ?? ""}`);
    first.current = false;
  }, [path]);
  return null;
}
