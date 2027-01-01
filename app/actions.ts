"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { editUser, gamesBy, guard, ignore, member, refresh, type Action, type FormState } from "@/lib/action-kit";
import { getUser, limit } from "@/lib/auth";
import { mark } from "@/lib/pulse";
import { addPlay, getAllReviews, getGame, isDeveloper, LOVE, loves, refreshComments, refreshRating, updateGame, WORK, type Comment, type Report, type Review } from "@/lib/games";
import { hasPlayed } from "@/lib/fair";
import { notify } from "@/lib/notes";
import { approve, readAuthRequest, requestOrigin } from "@/lib/oauth";
import { getThread, sendMessage, setBlocked, validHandle } from "@/lib/messages";
import { changeGame, file, link, publishGame, slugify, text } from "@/lib/publish";
import { allSkills, type Skill } from "@/lib/skills";
import { removeComment, removeGame, removeReview } from "@/lib/staff";
import { updateDoc, updateItem, UserError } from "@/lib/store";
import { tellTeam } from "@/lib/team";
import { saveImage } from "@/lib/upload";

export const saveProfile: Action = async (_, form) => guard(async () => {
  const user = await member();
  const name = text(form, "name", 40, "Display name");
  const bio = text(form, "bio", 300);
  const url = link(text(form, "link", 200));
  const photo = file(form, "avatar");
  const avatar = photo ? (user.avatar ?? 0) + 1 : user.avatar;
  if (photo) await saveImage(`avatars/${user.handle}/${avatar}`, photo);
  await editUser(user.handle, (u) => ({ ...u, name, bio, link: url, avatar, collab: form.get("collab") === "on", dmsOff: form.get("dms") !== "on" }));
  if (name !== user.name)
    for (const g of await gamesBy(user.handle)) await updateGame(g.slug, (x) => ({ ...x, makerName: name }));
  refresh();
  return { ok: "Profile saved" };
});

/* ---------- Games ---------- */

export const submitGame: Action = async (_, form) => guard(async () => {
  const slug = await publishGame(await member(), form);
  await mark(["c"]);
  refresh();
  redirect(`/games/${slug}?published=1`);
});

export const editGame: Action = async (_, form) => guard(async () => {
  const slug = await changeGame(await member(), form);
  refresh();
  redirect(`/games/${slug}`);
});

export const deleteGame: Action = async (_, form) => guard(async () => {
  const user = await member();
  await removeGame(user, String(form.get("slug")));
  refresh();
  redirect(`/u/${user.handle}`);
});

export async function countPlay(slug: string) {
  const game = await getGame(slug);
  if (!game) return;
  try {
    await limit(`play-${slug.slice(0, 40)}`, 30, 60);
    await mark(["p"]);
    const people = await addPlay(slug);
    if (/^([15]0+)$/.test(String(people))) await notify(game.maker, { kind: "milestone", slug, n: people });
  } catch (e) {
    if (!(e instanceof UserError)) console.error("countPlay", e);
  }
}

/* ---------- Reviews ---------- */

/** `body` is left out when someone only taps a button, so what they wrote before stays. */
async function putReview(slug: string, love: boolean, body?: string) {
  const user = await member(), game = await getGame(slug);
  if (!game || game.hidden) throw new UserError("That game is no longer here.");
  if (game.maker === user.handle) throw new UserError("You can't rate your own game.");
  if (!(await getAllReviews(slug)).some((r) => r.handle === user.handle) && !(await hasPlayed(slug))) throw new UserError("Play for ten seconds first, then rate it.");
  await limit("review", 60, 60, user.handle);
  let first = true;
  await updateDoc<Review[]>(`reviews/${slug}`, (all) => {
    const old = all?.find((r) => r.handle === user.handle);
    first = !old;
    const next: Review = { handle: user.handle, name: user.name, rating: old && loves(old) === love ? old.rating : love ? LOVE : WORK, text: body ?? old?.text ?? "", at: Date.now(), ...(old?.reply ? { reply: old.reply } : {}) };
    return [next, ...(all ?? []).filter((r) => r.handle !== user.handle)];
  });
  await mark(["r"]);
  await refreshRating(slug);
  if (!user.reviewed.includes(slug)) await editUser(user.handle, (u) => ({ ...u, reviewed: [...new Set([...u.reviewed, slug])] }));
  if (first) await notify(game.maker, { kind: "review", slug, by: user.handle });
  refresh();
}
/** One tap. Returns what went wrong, if anything. */
export async function rate(slug: string, love: boolean): Promise<string | undefined> {
  try { await putReview(String(slug), love === true); } catch (e) { if (e instanceof UserError) return e.message; throw e; }
}
export const saveReview: Action = async (_, form) => guard(async () => {
  const body = text(form, "text", 1500);
  await putReview(String(form.get("slug")), form.get("love") === "yes", body);
  return { ok: body ? "Review posted" : "Saved" };
});

export async function deleteReview(form: FormData) {
  const user = await getUser();
  if (user) await removeReview(user, String(form.get("slug")), String(form.get("handle"))).catch(ignore);
  refresh();
}

export const replyToReview: Action = async (_, form) => guard(async () => {
  const user = await member();
  const slug = String(form.get("slug"));
  const game = await getGame(slug);
  if (!game || !isDeveloper(game, user)) throw new UserError("Only the developer can reply.");
  const body = text(form, "text", 800, "Reply");
  await updateDoc<Review[]>(`reviews/${slug}`, (all) =>
    (all ?? []).map((r) => (r.handle === form.get("handle") ? { ...r, reply: { text: body, at: Date.now() } } : r)));
  await notify(String(form.get("handle")), { kind: "answer", slug, by: user.handle, dev: true });
  refresh();
  return { ok: "Reply posted" };
});

/* ---------- Comments ---------- */

export const postComment: Action = async (_, form) => guard(async () => {
  const user = await member();
  const slug = String(form.get("slug"));
  const game = await getGame(slug);
  if (!game || game.hidden) throw new UserError("That game is no longer here.");
  const body = text(form, "text", 1500, "Comment");
  await limit("comment", 30, 60, user.handle);
  // Remembered on the account first, so closing it always finds the comment.
  if (!user.commented?.includes(slug)) await editUser(user.handle, (u) => ({ ...u, commented: [...new Set([...(u.commented ?? []), slug])] }));
  const id = randomUUID();
  let starter = "";
  await updateDoc<Comment[]>(`comments/${slug}`, (all) => {
    const list = all ?? [];
    if (list.length >= 5000) throw new UserError("This game has reached its limit for comments.");
    const to = form.get("parent") ? list.find((c) => c.id === form.get("parent")) : undefined;
    if (form.get("parent") && !to) throw new UserError("That comment is gone.");
    starter = (to?.parent ? list.find((c) => c.id === to.parent) : to)?.handle ?? "";
    return [...list, {
      id, handle: user.handle, name: user.name, text: body, at: Date.now(),
      ...(to ? { parent: to.parent ?? to.id } : {}), ...(isDeveloper(game, user) ? { dev: true } : {}),
    }];
  });
  await refreshComments(slug);
  if (validHandle(starter)) await notify(starter, { kind: "reply", slug, by: user.handle, ...(isDeveloper(game, user) ? { dev: true } : {}) });
  if (game.maker !== starter) await notify(game.maker, { kind: "comment", slug, by: user.handle });
  refresh();
  return { ok: "Comment posted" };
});

export async function deleteComment(form: FormData) {
  const user = await getUser();
  if (user) await removeComment(user, String(form.get("slug")), String(form.get("id"))).catch(ignore);
  refresh();
}

export const report: Action = async (_, form) => guard(async () => {
  const slug = String(form.get("slug"));
  if (!(await getGame(slug))) throw new UserError("That game is no longer here.");
  const reason = text(form, "reason", 600, "Reason");
  const review = String(form.get("review") ?? "").slice(0, 20) || undefined;
  const comment = String(form.get("comment") ?? "").slice(0, 40) || undefined;
  await limit("report", 10, 60);
  await updateDoc<Report[]>("reports", (all) => [{ id: randomUUID(), slug, review, comment, reason, at: Date.now() }, ...(all ?? [])].slice(0, 500));
  tellTeam("Someone reported something on a game's page.");
  return { ok: "Thanks. A moderator will look at it." };
});

/* ---------- Skills ---------- */

/** A skill tells someone's AI what to do, so a moderator reads every one before it's listed. */
export const submitSkill: Action = async (_, form) => guard(async () => {
  const user = await member();
  const title = text(form, "title", 50, "Name");
  const summary = text(form, "summary", 160, "What it's for").replace(/\s+/g, " ");
  const body = text(form, "body", 20000, "Instructions");
  if (form.get("rights") !== "on") throw new UserError("Confirm that the skill is yours to share.");
  await limit("skill", 5, 60, user.handle);
  const base = slugify(title);
  const slug = (await allSkills()).some((s) => s.slug === base) || base === "new" ? `${base}-${randomUUID().slice(0, 5)}` : base;
  await updateItem<Skill>("skills", slug, (cur) => cur ?? { slug, title, summary, body, by: user.handle, byName: user.name, created: Date.now(), live: false });
  tellTeam(`The skill ${title} by ${user.name} is waiting for review.`, user.handle);
  refresh();
  return { ok: "Thanks. A moderator reads every skill before it's listed, and you'll get a notification when yours is up." };
});

/* ---------- Private messages ---------- */

export const postMessage: Action = async (_, form) => guard(async () => {
  await sendMessage(await member(), String(form.get("to")), text(form, "text", 2000, "Message"));
  refresh();
  return { ok: "Sent" };
});

export async function toggleBlock(form: FormData) {
  const user = await getUser();
  const other = String(form.get("handle"));
  if (!user || !validHandle(other) || other === user.handle) return;
  await setBlocked(user.handle, other, form.get("on") === "1");
  refresh();
}

/** Moderators can't open private threads. Reporting one sends them its last 20 messages. */
export const reportThread: Action = async (_, form) => guard(async () => {
  const user = await member();
  const about = String(form.get("handle"));
  if (!validHandle(about)) throw new UserError("That account doesn't exist.");
  const lines = (await getThread(user.handle, about)).slice(-20).map((m) => `${m.from}: ${m.text}`);
  if (!lines.length) throw new UserError("There is nothing to report here.");
  const reason = text(form, "reason", 600, "Reason");
  await limit("report", 10, 60);
  await updateDoc<Report[]>("reports", (all) => [{ id: randomUUID(), slug: "", dm: { by: user.handle, about, lines }, reason, at: Date.now() }, ...(all ?? [])].slice(0, 500));
  tellTeam("Someone reported a private conversation.");
  return { ok: "Thanks. A moderator will look at it." };
});

/* ---------- Connected AI apps ---------- */

/** The person pressed "Allow" on /authorize. Sends a one-time code back to their AI app. */
export const approveApp: (prev: FormState & { to?: string }, form: FormData) => Promise<FormState & { to?: string }> = async (_, form) => {
  const user = await getUser();
  if (!user) return { error: "You've been signed out. Sign in and try again." };
  const request = readAuthRequest(Object.fromEntries([...form].map(([k, v]) => [k, String(v)])));
  if ("problem" in request) return { error: request.problem };
  return { to: approve(request, user, await requestOrigin()) };
};
