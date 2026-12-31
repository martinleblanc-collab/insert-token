import { serveImage } from "@/lib/image";

export async function GET(_: Request, { params }: { params: Promise<{ handle: string; version: string }> }) {
  const { handle, version } = await params;
  if (!/^[a-z0-9_]{3,20}$/.test(handle) || !/^\d+$/.test(version)) return new Response("Not found", { status: 404 });
  return serveImage(`avatars/${handle}/${version}`, 240);
}
