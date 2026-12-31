"use server";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { getGame, updateGame } from "@/lib/games";
import { notify } from "@/lib/notes";

/** Features a game on the front page, or stops. The developer hears about it the first time. */
export async function setFeatured(form: FormData) {
  if (!(await getUser())?.admin) return;
  const game = await getGame(String(form.get("slug") ?? ""));
  if (!game) return;
  const on = form.get("on") === "1";
  await updateGame(game.slug, (g) => ({ ...g, featured: on }));
  if (on && !game.featured && !game.hidden) await notify(game.maker, { kind: "featured", slug: game.slug });
  revalidatePath("/", "layout");
}
