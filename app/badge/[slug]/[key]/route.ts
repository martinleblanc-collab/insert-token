import { getGame } from "@/lib/games";
import { awardImage } from "@/lib/og";
import { getPicks, pastPicks } from "@/lib/picks";

/** The banner for a game that won, such as /badge/my-game/2026-12-31 or /badge/my-game/2026-12. Only real winners have one. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; key: string }> }) {
  const { slug, key } = await params;
  const kind = key.length === 7 ? "month" : "day";
  const [game, picks] = await Promise.all([getGame(slug), getPicks()]);
  if (!game || game.hidden || !pastPicks(picks, kind).some((p) => p.key === key && p.slug === slug)) return new Response("Not found", { status: 404 });
  const image = await awardImage(kind, !new URL(req.url).searchParams.has("flat"));
  // Games on other sites and in the sandbox show it, so any site may read it.
  return new Response(image.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=86400", "Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin" } });
}
