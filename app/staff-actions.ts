"use server";
import { redirect } from "next/navigation";
import { guard, ignore, member, refresh, type Action } from "@/lib/action-kit";
import { getGame, updateGame } from "@/lib/games";
import { text } from "@/lib/publish";
import { tellTeam } from "@/lib/team";
import * as staff from "@/lib/staff";

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
/** For buttons without a form to show an error in. */
const press = async (fn: () => Promise<unknown>) => { await fn().catch(ignore); refresh(); };

export async function reviewGame(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  return guard(async () => {
    const to = field(form, "to");
    if (to !== "approve" && to !== "changes" && to !== "reject") return {};
    await staff.reviewGame(await member(), field(form, "slug"), to, field(form, "note"));
    refresh();
    return {};
  });
}
/** The developer is done with the changes. Saving the game does the same. */
export async function resubmitGame(form: FormData) {
  const user = await member();
  const game = await getGame(field(form, "slug"));
  if (game?.maker !== user.handle || game.review?.state !== "changes") return;
  await updateGame(game.slug, (g) => ({ ...g, review: { ...g.review!, state: "waiting", at: Date.now() } }));
  tellTeam(`${game.title} by ${game.makerName} is waiting for review again.`, user.handle);
  refresh();
}
export async function setHidden(form: FormData) { const user = await member(); await press(() => staff.hideGame(user, field(form, "slug"), field(form, "on") === "1")); }
export async function setFeatured(form: FormData) { const user = await member(); await press(() => staff.featureGame(user, field(form, "slug"), field(form, "on") === "1")); }
export async function approveReview(form: FormData) { const user = await member(); await press(() => staff.approveRating(user, field(form, "slug"), field(form, "handle"))); }
export async function closeReport(form: FormData) { const user = await member(); await press(() => staff.closeReport(user, field(form, "id"))); }
export async function decideSkill(form: FormData) { const user = await member(); await press(() => staff.decideSkill(user, field(form, "slug"), field(form, "on") === "1")); }
export async function removePick(form: FormData) { const user = await member(); await press(() => staff.dropPick(user, field(form, "kind") === "month" ? "month" : "day", field(form, "when"))); }
export async function deletePost(form: FormData) { const user = await member(); await press(() => staff.removePost(user, field(form, "kind"), field(form, "slug"))); }
export async function removeModerator(form: FormData) { const user = await member(); await press(() => staff.removeModerator(user, field(form, "handle"))); }

export const closeAccount: Action = async (_, form) => guard(async () => {
  await staff.closeAccount(await member(), field(form, "handle"));
  refresh();
  return { ok: "The account is closed." };
});
export const addModerator: Action = async (_, form) => guard(async () => {
  const name = await staff.addModerator(await member(), text(form, "handle", 21, "Username"));
  refresh();
  return { ok: `${name} is now a moderator.` };
});
export const savePick: Action = async (_, form) => guard(async () => {
  const kind = form.get("kind") === "month" ? "month" : "day";
  const game = await staff.setPick(await member(), kind, field(form, "when"), field(form, "slug"), text(form, "note", 160));
  refresh();
  return { ok: `${game.title} is saved as game of the ${kind}.` };
});
export const savePost: Action = async (_, form) => guard(async () => {
  const kind = form.get("kind") === "guide" ? "guide" : "blog";
  const slug = await staff.writePost(await member(), { kind, title: text(form, "title", 100, "Title"), summary: text(form, "summary", 200, "Summary"), body: text(form, "body", 60000, "Text"), slug: field(form, "slug") || undefined });
  refresh();
  redirect(`/${kind === "guide" ? "guides" : "blog"}/${slug}`);
});
/** An admin's own line about a game. */
export const pickGame: Action = async (_, form) => guard(async () => {
  const note = field(form, "note");
  await staff.pickGame(await member(), field(form, "slug"), note);
  refresh();
  return { ok: note ? "Saved" : "The pick is removed." };
});
