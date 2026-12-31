import { getFile } from "./store";

/** Serves an uploaded cover or avatar. The type comes from the file itself, never from the uploader. */
export async function serveImage(name: string) {
  const file = await getFile(name);
  if (!file) return new Response("Not found", { status: 404 });
  const bytes = new Uint8Array(await new Response(file as BodyInit).arrayBuffer());
  const type = bytes[0] === 0xff ? "image/jpeg" : bytes[0] === 0x89 ? "image/png" : "image/webp";
  return new Response(bytes, {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
