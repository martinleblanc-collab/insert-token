"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getUser, limit, type User } from "@/lib/auth";
import { getGame } from "@/lib/games";
import { updateDoc } from "@/lib/store";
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
