import { promises as fs } from "node:fs";
import path from "node:path";
import { getGame, type Game } from "@/lib/games";
import { gameImage, OG_SIZE, siteImage } from "@/lib/og";
import { SITE } from "@/lib/site";
import { getFile } from "@/lib/store";

export const size = OG_SIZE, contentType = "image/png", alt = "The game, its name and a short description";

/** The game's cover or first screenshot, made the right size. Null if there is none or it can't be read. */
async function picture(game: Game) {
  try {
    const name = game.cover ? `covers/${game.slug}/${game.cover}` : game.shots?.length ? `shots/${game.slug}/${game.shots[0]}/0` : null;
    const file = name ? await getFile(name) : null;
    const bytes = file ? Buffer.from(await new Response(file as BodyInit).arrayBuffer())
      : game.kind === "house" ? await fs.readFile(path.join(process.cwd(), "public", "house", game.slug, "1.jpg")) : null;
    if (!bytes) return null;
    // Share images can't hold WebP, so everything becomes a JPG.
    const { default: sharp } = await import("sharp");
    return `data:image/jpeg;base64,${(await sharp(bytes).resize(1200, 630, { fit: "cover", position: "top" }).jpeg({ quality: 86 }).toBuffer()).toString("base64")}`;
  } catch (e) {
    console.error("share image", e);
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const game = await getGame((await params).slug);
  if (!game || game.hidden) return siteImage(SITE.tagline);
  const image = await picture(game);
  return image ? gameImage({ title: game.title, tagline: game.tagline, maker: game.makerName, genre: game.genre }, image) : siteImage(`Play ${game.title}`);
}
