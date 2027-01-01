"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Short pages under one address, such as /settings#email. Hidden ones stay in place, so nothing someone typed is lost. */
export function Pages({ label, start, pages }: { label: string; start?: string; pages: { id: string; name: string; body: ReactNode }[] }) {
  const [at, setAt] = useState(start ?? pages[0].id);
  useEffect(() => {
    const read = () => { const id = location.hash.slice(1); if (pages.some((p) => p.id === id)) setAt(id); else if (!id) setAt(start ?? pages[0].id); };
    read();
    addEventListener("hashchange", read);
    addEventListener("popstate", read);
    return () => { removeEventListener("hashchange", read); removeEventListener("popstate", read); };
  }, [start, pages.length]);
  return (
    <>
      <nav className="chips" aria-label={label}>{pages.map((p) => (
        <a key={p.id} href={`#${p.id}`} aria-current={p.id === at ? "page" : undefined} onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          // The browser would scroll down to the page's first line.
          e.preventDefault();
          if (p.id !== at) history.pushState(null, "", `#${p.id}`);
          setAt(p.id);
        }}>{p.name}</a>
      ))}</nav>
      {pages.map((p) => <div key={p.id} className="one-page" hidden={p.id !== at}>{p.body}</div>)}
    </>
  );
}
