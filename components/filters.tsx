"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { GENRES, SORTS, TOOLS } from "@/lib/site";
import { Search } from "./search";

type Values = { q: string; genre: string; tool: string; sort: string; touch: boolean; model: string };

/** One row of filters. A menu applies as soon as it changes, and the search when you press Enter. */
export function Filters({ now }: { now: Values }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const go = (form: HTMLFormElement) => {
    const p = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (v) p.set(k, String(v));
    start(() => router.push(`/games${p.size ? `?${p}` : ""}`, { scroll: false }));
  };
  const on = (v: string) => (v ? "is-set" : undefined);
  return (
    <form key={JSON.stringify(now)} className="filters" role="search" action="/games" aria-busy={busy}
      onSubmit={(e) => { e.preventDefault(); go(e.currentTarget); }} onChange={(e) => { if ((e.target as HTMLElement).getAttribute("name") !== "q") go(e.currentTarget); }}>
      {now.model && <input type="hidden" name="model" value={now.model} />}
      <Search value={now.q} placeholder="Search games" />
      <div className="filter-menus">
        <label><span className="sr">Genre</span><select name="genre" defaultValue={now.genre} className={on(now.genre)}><option value="">All genres</option>{GENRES.map((g) => <option key={g} value={g}>{g}</option>)}</select></label>
        <label><span className="sr">Made with</span><select name="tool" defaultValue={now.tool} className={on(now.tool)}><option value="">Any AI</option>{TOOLS.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label><span className="sr">Works on</span><select name="touch" defaultValue={now.touch ? "1" : ""} className={on(now.touch ? "1" : "")}><option value="">Any device</option><option value="1">Works on phones</option></select></label>
        <label><span className="sr">Sort by</span><select name="sort" defaultValue={now.sort} className={on(now.sort)}><option value="">{now.q ? "Best match" : "Newest"}</option>{Object.entries(SORTS).filter(([k]) => now.q || k !== "new").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      </div>
    </form>
  );
}
