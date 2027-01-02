"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";

/** Loads the page it leads to as soon as someone points at it, so it's there when they click. */
export function QuickLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const [near, setNear] = useState(false);
  return <Link href={href} className={className} prefetch={near ? true : null} onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)}>{children}</Link>;
}
