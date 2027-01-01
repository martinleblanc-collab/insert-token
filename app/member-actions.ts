"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getUser, limit, type User } from "@/lib/auth";
import { follow, markSaved } from "@/lib/fans";
import { getGame, updateGame } from "@/lib/games";
import { updateDoc, UserError } from "@/lib/store";
import { agentKey } from "@/lib/ticket";

/** Saves a game for later, or removes it. */
export async function setSaved(slug: string, on: boolean) {
  const user = await getUser();
  if (!user || (on && !(await getGame(slug)))) return;
  await updateDoc<User>(`users/${user.handle}`, (u) => ({ ...(u ?? user), saved: [...(on ? [slug] : []), ...(u?.saved ?? []).filter((x) => x !== slug)].slice(0, 500) }));
  await markSaved(slug, user.handle, on);
  revalidatePath("/saved");
}

/** Returns what went wrong, if anything. */
export async function setFollow(handle: string, on: boolean): Promise<string | undefined> {
  const user = await getUser();
  if (!user) return "You've been signed out. Sign in and try again.";
  try { await follow(user, handle, on); } catch (e) { if (e instanceof UserError) return e.message; throw e; }
  revalidatePath("/", "layout");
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

/** Closes the checklist on a game's page. */
export async function closeChecklist(form: FormData) {
  const user = await getUser();
  if (user) await updateGame(String(form.get("slug") ?? ""), (g) => (g.maker === user.handle ? { ...g, listOff: true } : g));
  revalidatePath("/", "layout");
}
