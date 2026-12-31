import { serveImage } from "@/lib/image";

/** Screenshots. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  if (!/^[a-z0-9-]+$/.test(slug) || !/^[a-z0-9]+$/.test(id)) return new Response("Not found", { status: 404 });
  return serveImage(`shots/${slug}/${id}/0`);
}
