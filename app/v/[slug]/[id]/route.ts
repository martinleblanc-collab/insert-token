import { getPart } from "@/lib/store";

/** Gameplay videos. They're sent in parts of a few MB, so a big one starts right away. Safari only plays videos that come like this. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const part = /^[a-z0-9-]+$/.test(slug) && /^[a-z0-9]+$/.test(id) ? await getPart(`clips/${slug}/${id}/0`, req.headers.get("range")) : null;
  if (!part) return new Response("Not found", { status: 404 });
  if (!part.body) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${part.size || "*"}` } });
  const some = part.from !== undefined;
  return new Response(part.body as BodyInit, {
    status: some ? 206 : 200,
    headers: {
      "Content-Type": part.type === "video/webm" ? "video/webm" : "video/mp4", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes",
      "Content-Length": String(some ? part.to! - part.from! + 1 : part.size), ...(some && { "Content-Range": `bytes ${part.from}-${part.to}/${part.size}` }),
    },
  });
}
