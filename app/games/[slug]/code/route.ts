import { zipSync } from "fflate";
import { getUser } from "@/lib/auth";
import { getGame } from "@/lib/games";
import { canRemix, readCode } from "@/lib/remix";

/** The game's source, for people who want to remix it. Always sent as plain text or a download, so it never runs here. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const game = await getGame((await params).slug);
  const own = !!game && game.kind !== "link" && (await getUser())?.handle === game.maker;
  if (!game || (!canRemix(game) && !own)) return new Response("Not found", { status: 404 });
  const files = await readCode(game);
  const names = Object.keys(files);
  if (!names.length) return new Response("Not found", { status: 404 });
  const save = new URL(req.url).searchParams.has("download");
  const one = names.length === 1;
  // Streamed, because Vercel refuses a whole response of more than 4.5 MB.
  return new Response(new Blob([(one ? files[names[0]] : zipSync(files)) as BlobPart]).stream(), {
    headers: {
      "Content-Type": one ? "text/plain; charset=utf-8" : "application/zip", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", "Cache-Control": "private, no-cache",
      ...(save || !one ? { "Content-Disposition": `attachment; filename="${game.slug}.${one ? "html" : "zip"}"` } : {}),
    },
  });
}
