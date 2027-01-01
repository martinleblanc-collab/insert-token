// Who follows a developer and who saved a game, and telling them when something new is out.
import "server-only";
import { after } from "next/server";
import { editUser } from "./action-kit";
import { limit, type User } from "./auth";
import type { Game } from "./games";
import { getInbox } from "./messages";
import { notify } from "./notes";
import { deleteDoc, getDoc, updateDoc, UserError } from "./store";

const list = async (key: string) => (await getDoc<string[]>(key)) ?? [];
const mark = (key: string, handle: string, on: boolean) => updateDoc<string[]>(key, (all) => [...(all ?? []).filter((h) => h !== handle), ...(on ? [handle] : [])]);
export const followers = (handle: string) => list(`fans/${handle}`);
export const markSaved = (slug: string, handle: string, on: boolean) => mark(`savers/${slug}`, handle, on);
export const dropSavers = (slug: string) => deleteDoc(`savers/${slug}`);

export async function follow(user: User, handle: string, on: boolean) {
  const to = /^[a-z0-9_]{3,20}$/.test(handle) ? await getDoc<User>(`users/${handle}`) : null;
  if (on && (!to || to.banned || to.handle === user.handle || (await getInbox(handle)).blocked.includes(user.handle))) throw new UserError("You can't follow this account.");
  await limit("follow", 60, 60, user.handle);
  const before = await followers(handle);
  if (to) await mark(`fans/${handle}`, user.handle, on);
  await editUser(user.handle, (u) => ({ ...u, following: [...(on ? [handle] : []), ...(u.following ?? []).filter((h) => h !== handle)].slice(0, 500) }));
  if (on && !before.includes(user.handle)) await notify(handle, { kind: "follow", slug: "", by: user.handle });
}

/** Tells followers about a new game, or the people who saved a game about a new version. Runs once the page has answered. */
export function tellFans(game: Pick<Game, "slug" | "maker">, kind: "release" | "update") {
  after(async () => {
    try {
      for (const to of (await list(kind === "release" ? `fans/${game.maker}` : `savers/${game.slug}`)).slice(-1000)) await notify(to, { kind, slug: game.slug, by: game.maker });
    } catch (e) { console.error("tellFans", e); }
  });
}

/** When an account is deleted. */
export async function dropFans(user: User) {
  for (const h of user.following ?? []) await mark(`fans/${h}`, user.handle, false);
  for (const s of user.saved ?? []) await markSaved(s, user.handle, false);
  for (const h of await followers(user.handle)) if (await getDoc(`users/${h}`)) await editUser(h, (u) => ({ ...u, following: (u.following ?? []).filter((x) => x !== user.handle) }));
  await deleteDoc(`fans/${user.handle}`);
}
