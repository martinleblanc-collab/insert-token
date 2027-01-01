import "server-only";
import { cache } from "react";
import { marked } from "marked";
import { getShared } from "./store";
import { ARTICLES } from "@/content/articles";

export type Post = {
  slug: string;
  kind: "blog" | "guide";
  title: string;
  summary: string;
  body: string;
  author: string;
  date: number;
  /** Set for articles that ship with the code. They can't be edited in the admin page. */
  builtIn?: boolean;
  /** Slugs to suggest at the end. Without it, the posts that follow. */
  next?: string[];
  /** The slug of the game it's about. The article then links to the game, and the game to the article. */
  game?: string;
  /** For search results, when the summary is too short to say what the article covers. */
  description?: string;
};

/** Posts written in the admin page, followed by the articles in content/articles.ts. */
export const getPosts = cache(async (kind: Post["kind"]) => {
  const saved = ((await getShared<Post[]>("posts")) ?? []).filter((p) => p.kind === kind);
  const have = new Set(saved.map((p) => p.slug));
  const all = [...saved, ...ARTICLES.filter((p) => p.kind === kind && !have.has(p.slug))];
  return kind === "blog" ? all.sort((a, b) => b.date - a.date) : all;
});

/** Only admins and this codebase write posts, so their Markdown is trusted. */
export const render = (md: string) => marked.parse(md, { async: false }) as string;
export const minutes = (md: string) => Math.max(1, Math.round(md.split(/\s+/).length / 220));
