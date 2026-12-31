"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from "react";

type Item = { href: string; label: string; text?: string; icon?: ReactNode };
export type Menu = { label: string; groups: { title: string; items: Item[]; chips?: boolean }[]; feature?: ReactNode };

/** The main navigation. On a computer the menus share one panel that glides between them. On a phone they stack in one sheet. */
export function Mega({ menus, unread, account, theme }: { menus: Menu[]; unread: number | null; account: ReactNode; theme: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState<number | null>(null);
  const [height, setHeight] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const last = useRef(0);
  if (open !== null) last.current = open;

  useEffect(() => setOpen(null), [path]);
  useEffect(() => { setHeight(open === null ? 0 : panels.current[open]?.offsetHeight ?? 0); }, [open]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const inside = root.current?.querySelector(".mega-panel")?.contains(document.activeElement);
      setOpen(null);
      if (inside) [...(root.current?.querySelectorAll<HTMLElement>("[aria-expanded]") ?? [])].find((b) => b.offsetParent && b.getAttribute("aria-expanded") === "true")?.focus();
    };
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onDown);
    return () => { removeEventListener("keydown", onKey); removeEventListener("pointerdown", onDown); };
  }, [open]);

  // Only a mouse opens on hover. Touch and keyboard use the buttons.
  const soon = (e: PointerEvent, next: number | null, wait: number) => {
    if (e.pointerType !== "mouse" || matchMedia("(max-width: 56rem)").matches) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), wait);
  };
  const toggle = (i: number) => { clearTimeout(timer.current); setOpen(open === i ? null : i); };
  const onBlur = (e: FocusEvent) => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(null); };
  const here = (m: Menu) => m.groups.some((g) => g.items.some((i) => !i.href.includes("?") && (path === i.href || path.startsWith(`${i.href}/`))));

  return (
    <div ref={root} className={open === null ? "mega" : "mega is-open"} onPointerLeave={(e) => soon(e, null, 150)} onBlur={onBlur}>
      <nav className="mega-bar" aria-label="Main">
        {menus.map((m, i) => (
          <button key={m.label} type="button" className={here(m) ? "mega-top is-here" : "mega-top"} aria-expanded={open === i} aria-controls={`menu-${i}`}
            onPointerEnter={(e) => soon(e, i, open === null ? 40 : 0)} onClick={() => toggle(i)}>
            {m.label}<CaretDown weight="bold" aria-hidden />
          </button>
        ))}
        {unread !== null && <Link className={path.startsWith("/messages") ? "mega-top is-here" : "mega-top"} href="/messages">Messages{unread > 0 && <span className="badge"><span className="sr">, </span>{unread}<span className="sr"> new</span></span>}</Link>}
      </nav>
      <button type="button" className="mega-burger" aria-expanded={open !== null} aria-controls="mega-panel" aria-label={open === null ? "Open menu" : "Close menu"} onClick={() => setOpen(open === null ? 0 : null)}>
        <span /><span />{!!unread && <i />}
      </button>
      <div className="mega-shade" onPointerMove={(e) => { if (open !== null) soon(e, null, 150); }} onClick={() => setOpen(null)} />
      <div id="mega-panel" className="mega-panel" style={{ height }} inert={open === null} onPointerEnter={() => clearTimeout(timer.current)}>
        {menus.map((m, i) => {
          const at = open ?? last.current;
          return (
            <div key={m.label} id={`menu-${i}`} ref={(el) => { panels.current[i] = el; }} className={`mega-menu ${i === at ? "is-on" : i < at ? "is-left" : "is-right"}`}>
              <div className="wrap mega-in">
                <p className="mega-name">{m.label}</p>
                {m.groups.map((g) => (
                  <div key={g.title} className={g.chips ? "mega-group mega-chips" : "mega-group"}>
                    <p className="mega-title">{g.title}</p>
                    <ul>{g.items.map((it) => <li key={it.href}><Link href={it.href} onClick={() => setOpen(null)}>{it.icon && <i aria-hidden="true">{it.icon}</i>}<b>{it.label}</b>{it.text && <span>{it.text}</span>}</Link></li>)}</ul>
                  </div>
                ))}
                {m.feature && <div className="mega-group mega-feature" onClick={(e) => { if ((e.target as Element).closest("a")) setOpen(null); }}>{m.feature}</div>}
              </div>
            </div>
          );
        })}
        <div className="wrap mega-account" onClick={() => setOpen(null)}>{unread !== null && <Link href="/messages">Messages{unread > 0 && ` (${unread} new)`}</Link>}{account}{theme}</div>
      </div>
    </div>
  );
}

/** Each page fades in when you move between pages. */
export function PageFade({ children }: { children: ReactNode }) {
  return <div key={usePathname()} className="page-fade">{children}</div>;
}
