import { serveImage, widthOf } from "@/lib/image";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string; version: string }> }) {
  const { slug, version } = await params;
  if (!/^[a-z0-9-]+$/.test(slug) || !/^\d+$/.test(version)) return new Response("Not found", { status: 404 });
  return serveImage(`covers/${slug}/${version}`, widthOf(req));
}
