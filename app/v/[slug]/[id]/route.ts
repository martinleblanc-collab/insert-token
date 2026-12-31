import { getFile } from "@/lib/store";

/** Gameplay videos. Safari only plays a video that can be fetched in parts. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const file = /^[a-z0-9-]+$/.test(slug) && /^[a-z0-9]+$/.test(id) ? await getFile(`clips/${slug}/${id}/0`) : null;
  if (!file) return new Response("Not found", { status: 404 });
  const all = new Uint8Array(await new Response(file as BodyInit).arrayBuffer());
  const headers: Record<string, string> = { "Content-Type": all[0] === 0x1a ? "video/webm" : "video/mp4", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  const part = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (!part || (!part[1] && !part[2])) return new Response(all, { headers });
  const from = part[1] ? Number(part[1]) : Math.max(0, all.length - Number(part[2]));
  const to = part[1] && part[2] ? Math.min(Number(part[2]), all.length - 1) : all.length - 1;
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${all.length}` } });
  return new Response(all.slice(from, to + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${from}-${to}/${all.length}` } });
}
