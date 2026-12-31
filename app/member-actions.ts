"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getUser, limit, type User } from "@/lib/auth";
import { getGame, updateGame } from "@/lib/games";
import { link, ownGame } from "@/lib/publish";
import { getFile, updateDoc, UserError } from "@/lib/store";
import { agentKey } from "@/lib/ticket";

/** Saves a game for later, or removes it. */
export async function setSaved(slug: string, on: boolean) {
  const user = await getUser();
  if (!user || (on && !(await getGame(slug)))) return;
  await updateDoc<User>(`users/${user.handle}`, (u) => ({ ...(u ?? user), saved: [...(on ? [slug] : []), ...(u?.saved ?? []).filter((x) => x !== slug)].slice(0, 500) }));
  revalidatePath("/saved");
}

/** Makes a key for the person's agents, or turns the current one off. */
export async function setAgentKey(_: { ok?: string; code?: string }, form: FormData): Promise<{ ok?: string; code?: string }> {
  const user = await getUser();
  if (!user) return {};
  await limit("agentkey", 10, 60, user.handle);
  const id = form.get("off") ? undefined : randomUUID();
  await updateDoc<User>(`users/${user.handle}`, (u) => ({ ...(u ?? user), agentKey: id }));
  revalidatePath("/settings");
  return id ? { code: agentKey(user, id) } : { ok: "The key is turned off." };
}

/** Lets a game open on the developer's own site instead of the copy stored here, or the other way round. The copy is kept. */
export async function moveGame(_: { error?: string; ok?: string }, form: FormData): Promise<{ error?: string; ok?: string }> {
  try {
    const user = await getUser();
    if (!user) return { error: "You've been signed out. Sign in and try again." };
    const game = await ownGame(String(form.get("slug")), user);
    const back = form.get("back") === "1";
    const url = back ? "" : link(String(form.get("url") ?? "").trim());
    if (!back && !url) return { error: "Add the address where the game runs." };
    if (back && !(await getFile(`games/${game.slug}/${game.version}/index.html`))) return { error: "There is no copy of this game here." };
    await updateGame(game.slug, (g) => ({ ...g, kind: back ? "hosted" : "link", url: back ? undefined : url, updated: Date.now() }));
    revalidatePath("/", "layout");
    return { ok: back ? "The copy stored here opens again." : "The Play button now opens your own site." };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
}
