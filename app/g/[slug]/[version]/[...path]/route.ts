import { promises as fs } from "node:fs";
import path from "node:path";
import { getUser, isStaff } from "@/lib/auth";
import { getGame } from "@/lib/games";
import { addShim } from "@/lib/shim";
import { getFile } from "@/lib/store";
import { typeOf } from "@/lib/upload";

// Everything a player uploads is untrusted. The sandbox (without allow-same-origin) gives it a throwaway
// origin, even when opened directly, so it can never read this site's cookies or act as the player.
const SANDBOX = {
  "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-pointer-lock allow-orientation-lock allow-modals; frame-ancestors 'self'",
  "X-Content-Type-Options": "nosniff",
  "Access-Control-Allow-Origin": "*",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
};
const missing = () => new Response("Not found", { status: 404, headers: SANDBOX });

export async function GET(_: Request, { params }: { params: Promise<{ slug: string; version: string; path: string[] }> }) {
  const { slug, version, path: parts } = await params;
  const name = parts.join("/");
  const type = typeOf(name);
  if (!/^[a-z0-9-]+$/.test(slug) || !/^\d+$/.test(version) || !type || parts.some((p) => p === ".." || p === "." || /[\\/]/.test(p))) return missing();

  const isHtml = type.startsWith("text/html");
  if (!isHtml) {
    const file = await getFile(`games/${slug}/${version}/${name}`);
    if (!file) return missing();
    return new Response(file as BodyInit, { headers: { ...SANDBOX, "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "Vercel-CDN-Cache-Control": "max-age=86400" } });
  }

  const game = await getGame(slug);
  if (!game) return missing();
  if (game.hidden) {
    const user = await getUser();
    if (!user || !(isStaff(user) || user.handle === game.maker)) return missing();
  }
  let html: string;
  if (game.kind === "house") {
    if (name !== "index.html") return missing();
    html = await fs.readFile(path.join(process.cwd(), "games", `${game.slug}.html`), "utf8");
  } else {
    const file = await getFile(`games/${slug}/${version}/${name}`);
    if (!file) return missing();
    html = await new Response(file as BodyInit).text();
  }
  // Streamed, because Vercel refuses a whole response of more than 4.5 MB, and a page from a zip can be bigger.
  return new Response(new Blob([addShim(html)]).stream(), { headers: { ...SANDBOX, "Content-Type": type, "Cache-Control": "private, no-cache" } });
}
