import { getFile } from "./store";

/** The widths we send. The browser picks one that fits where the picture is shown. */
const WIDTHS = [240, 480, 720, 960, 1440];
const HEADERS = { "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable", "X-Content-Type-Options": "nosniff" };

/** Serves an uploaded picture. With a width it's made smaller and compressed as WebP, and Vercel's network keeps the result.
    The type comes from the file itself, never from the uploader. */
export async function serveImage(name: string, width?: number) {
  const file = await getFile(name);
  if (!file) return new Response("Not found", { status: 404 });
  const bytes = new Uint8Array(await new Response(file as BodyInit).arrayBuffer());
  if (width && WIDTHS.includes(width)) {
    try {
      const { default: sharp } = await import("sharp");
      const small = await sharp(bytes, { limitInputPixels: 50_000_000 }).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
      // A picture that was already small and well compressed can get bigger. Then the original is better.
      if (small.length < bytes.length) return new Response(new Uint8Array(small), { headers: { ...HEADERS, "Content-Type": "image/webp" } });
    } catch (e) {
      console.error("resize", name, e);
    }
  }
  const type = bytes[0] === 0xff ? "image/jpeg" : bytes[0] === 0x89 ? "image/png" : "image/webp";
  return new Response(bytes, { headers: { ...HEADERS, "Content-Type": type } });
}
export const widthOf = (req: Request) => Number(new URL(req.url).searchParams.get("w")) || undefined;
