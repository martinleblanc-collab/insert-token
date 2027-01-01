import { promises as fs } from "node:fs";
import path from "node:path";
import { localFile } from "@/lib/incoming";

/** Stands in for Vercel Blob on a developer's own computer. On the real site it doesn't exist. */
export async function PUT(req: Request, { params }: { params: Promise<{ handle: string; id: string }> }) {
  const { handle, id } = await params;
  const file = /^[a-z0-9_]{3,20}$/.test(handle) && /^[0-9a-f-]{36}\.(zip|html)$/.test(id) ? localFile(path.join(handle, id)) : null;
  if (!file) return new Response("Not found", { status: 404 });
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, new Uint8Array(await req.arrayBuffer()));
  return Response.json({ ok: true });
}
