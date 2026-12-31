import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Game } from "./games";
import { getFile, listFiles } from "./store";

export const canRemix = (g: Game | null | undefined): g is Game => !!g && !!g.remix && !g.hidden && g.kind !== "link";

/** The files the developer uploaded, exactly as they sent them. */
export async function readCode(game: Game): Promise<Record<string, Uint8Array>> {
  if (game.kind === "house") return { "index.html": await fs.readFile(path.join(process.cwd(), "games", `${game.slug}.html`)) };
  const folder = `games/${game.slug}/${game.version}`;
  const names = await listFiles(folder);
  const out: Record<string, Uint8Array> = {};
  for (let i = 0; i < names.length; i += 12)
    await Promise.all(names.slice(i, i + 12).map(async (n) => {
      const f = await getFile(`${folder}/${n}`);
      if (f) out[n] = new Uint8Array(await new Response(f as BodyInit).arrayBuffer());
    }));
  return out;
}

export type Branch = { game: Game; children: Branch[] };
/** Everything that grew from the same first game, or null when this one has no relatives. */
export function familyTree(all: Game[], game: Game): Branch | null {
  const bySlug = new Map(all.map((g) => [g.slug, g]));
  const kids = Map.groupBy(all.filter((g) => g.from), (g) => g.from!);
  let top = game;
  const seen = new Set([game.slug]);
  while (top.from && bySlug.has(top.from) && !seen.has(top.from)) { top = bySlug.get(top.from)!; seen.add(top.slug); }
  let left = 60;
  const grow = (g: Game, path: string[]): Branch => ({
    game: g,
    children: (kids.get(g.slug) ?? []).filter((k) => !path.includes(k.slug) && left-- > 0).sort((a, b) => a.created - b.created).map((k) => grow(k, [...path, g.slug])),
  });
  const tree = grow(top, []);
  return tree.children.length ? tree : null;
}
