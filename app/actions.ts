"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  checkPassword, endSession, getUser, hashCode, hashPassword, isStaff, limit, newRecoveryCode, same, startSession, type User,
} from "@/lib/auth";
import { addPlay, allGames, getGame, isDeveloper, refreshComments, refreshRating, updateGame, type Comment, type Game, type Report, type Review } from "@/lib/games";
import { notify } from "@/lib/notes";
import { approve, readAuthRequest, requestOrigin } from "@/lib/oauth";
import { today, type Picks } from "@/lib/picks";
import { getPosts, type Post } from "@/lib/posts";
import { eraseMessages, getThread, sendMessage, setBlocked, validHandle } from "@/lib/messages";
import { changeGame, file, link, ownGame, publishGame, slugify, text } from "@/lib/publish";
import { allSkills, dropSkills, type Skill } from "@/lib/skills";
import { deleteDoc, deleteFiles, getDoc, updateDoc, updateItem, UserError } from "@/lib/store";
import { removeAllFiles, saveImage } from "@/lib/upload";

export type FormState = { error?: string; ok?: string; code?: string };
type Action = (prev: FormState, form: FormData) => Promise<FormState>;

const guard = async (fn: () => Promise<FormState>): Promise<FormState> => {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
};
const safeNext = (v: unknown) => {
  const s = String(v ?? "");
  return /^\/(?![/\\])/.test(s) ? s : "/";
};
async function member() {
  const user = await getUser();
  if (!user) throw new UserError("You've been signed out. Sign in and try again.");
  return user;
}
async function admin() {
  const user = await member();
  if (!user.admin) throw new UserError("Only admins can do that.");
  return user;
}
const editUser = (handle: string, fn: (u: User) => User) =>
  updateDoc<User>(`users/${handle}`, (u) => {
    if (!u) throw new UserError("That account doesn't exist.");
    return fn(u);
  });
const gamesBy = async (handle: string) => (await allGames()).filter((g) => g.maker === handle);
const newPassword = (form: FormData) => {
  const p = String(form.get("password") ?? "");
  if (p.length < 8) throw new UserError("Use a password with at least 8 characters.");
  if (p.length > 200) throw new UserError("That password is too long.");
  return p;
};
const refresh = () => revalidatePath("/", "layout");

/* ---------- Accounts ---------- */

const RESERVED = ["admin", "house", "moderator", "support", "inserttoken", "insert_token", "staff", "official"];

export const signUp: Action = async (_, form) => guard(async () => {
  const handle = text(form, "handle", 20, "Username").toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(handle)) throw new UserError("Usernames are 3 to 20 letters, numbers or underscores.");
  if (RESERVED.includes(handle)) throw new UserError("That username is reserved. Pick another one.");
  const password = newPassword(form);
  if (form.get("agree") !== "on") throw new UserError("Tick the box to accept the rules.");
  await limit("signup", 8, 60);
  const code = newRecoveryCode();
  const hashed = await hashPassword(password);
  await updateDoc<User>(`users/${handle}`, (cur) => {
    if (cur) throw new UserError("That username is taken. Pick another one.");
    return { handle, name: handle, bio: "", link: "", created: Date.now(), password: hashed, recovery: hashCode(code), session: 1, reviewed: [] };
  });
  await startSession({ handle, session: 1 });
  return { ok: "Account created", code };
});

export const logIn: Action = async (_, form) => guard(async () => {
  const handle = text(form, "handle", 20, "Username").toLowerCase();
  const wrong = new UserError("The username or password is wrong.");
  if (!/^[a-z0-9_]{3,20}$/.test(handle)) throw wrong;
  await limit("login", 30, 15);
  await limit("login-name", 10, 15, handle);
  const user = await getDoc<User>(`users/${handle}`);
  if (!user || !(await checkPassword(String(form.get("password") ?? ""), user.password))) throw wrong;
  if (user.banned) throw new UserError("This account has been closed for breaking the rules.");
  await startSession(user);
  redirect(safeNext(form.get("next")));
});

export async function logOut() {
  await endSession();
  redirect("/");
}

export const recover: Action = async (_, form) => guard(async () => {
  const handle = text(form, "handle", 20, "Username").toLowerCase();
  const wrong = new UserError("That username and recovery code don't match.");
  if (!/^[a-z0-9_]{3,20}$/.test(handle)) throw wrong;
  const password = newPassword(form);
  await limit("recover", 10, 60);
  const code = newRecoveryCode();
  const given = hashCode(String(form.get("code") ?? ""));
  if (!(await getDoc<User>(`users/${handle}`))) throw wrong;
  const hashed = await hashPassword(password);
  const user = await editUser(handle, (u) => {
    if (!same(given, u.recovery) || u.banned) throw wrong;
    return { ...u, password: hashed, recovery: hashCode(code), session: u.session + 1 };
  });
  await startSession(user);
  return { ok: "Password changed", code };
});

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

export const changePassword: Action = async (_, form) => guard(async () => {
  const user = await member();
  await limit("password", 10, 60);
  if (!(await checkPassword(String(form.get("current") ?? ""), user.password))) throw new UserError("Your current password is wrong.");
  const hashed = await hashPassword(newPassword(form));
  await startSession(await editUser(user.handle, (u) => ({ ...u, password: hashed, session: u.session + 1 })));
  return { ok: "Password changed. Your other devices are signed out." };
});

export const deleteAccount: Action = async (_, form) => guard(async () => {
  const user = await member();
  await limit("password", 10, 60);
  if (!(await checkPassword(String(form.get("current") ?? ""), user.password))) throw new UserError("Your password is wrong.");
  for (const g of await gamesBy(user.handle)) {
    await updateGame(g.slug, () => null);
    await removeAllFiles(g.slug);
    await deleteDoc(`reviews/${g.slug}`);
    await deleteDoc(`comments/${g.slug}`);
  }
  for (const slug of user.reviewed) await dropReview(slug, user.handle);
  for (const slug of user.commented ?? []) await dropComments(slug, (c) => c.handle === user.handle);
  if (user.mod) await updateDoc<string[]>("team", (t) => (t ?? []).filter((h) => h !== user.handle));
  await eraseMessages(user.handle);
  await deleteDoc(`notes/${user.handle}`);
  await dropSkills(user.handle);
  await deleteFiles(`avatars/${user.handle}`);
  await deleteDoc(`users/${user.handle}`);
  await endSession();
  refresh();
  redirect("/");
});

/* ---------- Games ---------- */

export const submitGame: Action = async (_, form) => guard(async () => {
  const slug = await publishGame(await member(), form);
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
  const slug = String(form.get("slug"));
  const game = await ownGame(slug, user);
  if (game.kind === "house") await updateGame(slug, (g) => ({ ...g, hidden: true }));
  else {
    await updateGame(slug, () => null);
    await removeAllFiles(slug);
    await deleteDoc(`reviews/${slug}`);
    await deleteDoc(`comments/${slug}`);
  }
  refresh();
  redirect(`/u/${user.handle}`);
});

export async function countPlay(slug: string) {
  if (!(await getGame(slug))) return;
  try {
    await limit(`play-${slug.slice(0, 40)}`, 3, 60);
    await addPlay(slug);
  } catch (e) {
    if (!(e instanceof UserError)) console.error("countPlay", e);
  }
}

/* ---------- Reviews ---------- */

export const saveReview: Action = async (_, form) => guard(async () => {
  const user = await member();
  const slug = String(form.get("slug"));
  const game = await getGame(slug);
  if (!game || game.hidden) throw new UserError("That game is no longer here.");
  if (game.maker === user.handle) throw new UserError("You can't review your own game.");
  const rating = Number(form.get("rating"));
  if (![1, 2, 3, 4, 5].includes(rating)) throw new UserError("Pick a rating from 1 to 5.");
  const body = text(form, "text", 1500);
  await limit("review", 40, 60, user.handle);
  let first = true;
  await updateDoc<Review[]>(`reviews/${slug}`, (all) => {
    const old = all?.find((r) => r.handle === user.handle);
    first = !old;
    const next: Review = { handle: user.handle, name: user.name, rating, text: body, at: Date.now(), ...(old?.reply ? { reply: old.reply } : {}) };
    return [next, ...(all ?? []).filter((r) => r.handle !== user.handle)];
  });
  await refreshRating(slug);
  if (!user.reviewed.includes(slug)) await editUser(user.handle, (u) => ({ ...u, reviewed: [...new Set([...u.reviewed, slug])] }));
  if (first) await notify(game.maker, { kind: "review", slug, by: user.handle });
  refresh();
  return { ok: "Review posted" };
});

async function dropReview(slug: string, handle: string) {
  if (!(await getDoc(`reviews/${slug}`))) return;
  await updateDoc<Review[]>(`reviews/${slug}`, (all) => (all ?? []).filter((r) => r.handle !== handle));
  await refreshRating(slug);
}

export async function deleteReview(form: FormData) {
  const user = await getUser();
  if (!user) return;
  const handle = String(form.get("handle"));
  const slug = String(form.get("slug"));
  if ((handle !== user.handle && !isStaff(user)) || !(await getGame(slug))) return;
  await dropReview(slug, handle);
  if (await getDoc(`users/${handle}`)) await editUser(handle, (u) => ({ ...u, reviewed: u.reviewed.filter((s) => s !== slug) }));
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

/** Removes matching comments. One that others have answered leaves a placeholder, so their replies stay. */
async function dropComments(slug: string, match: (c: Comment) => boolean) {
  if (!(await getDoc(`comments/${slug}`))) return;
  await updateDoc<Comment[]>(`comments/${slug}`, (all) => {
    const left = (all ?? []).filter((c) => !c.parent || !match(c));
    const answered = new Set(left.map((c) => c.parent));
    return left.flatMap((c) => !match(c) && !c.gone ? [c] : answered.has(c.id) ? [{ id: c.id, handle: "", name: "", text: "", at: c.at, gone: true }] : []);
  });
  await refreshComments(slug);
}

export async function deleteComment(form: FormData) {
  const user = await getUser();
  const slug = String(form.get("slug"));
  if (!user || !(await getGame(slug))) return;
  const staff = isStaff(user);
  await dropComments(slug, (c) => c.id === form.get("id") && (staff || c.handle === user.handle));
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

/* ---------- Admin ---------- */

export const claimAdmin: Action = async (_, form) => guard(async () => {
  const user = await member();
  await limit("admin", 5, 60);
  const key = process.env.ADMIN_KEY;
  if (!key || !same(String(form.get("key") ?? "").trim(), key)) throw new UserError("That key is wrong.");
  await editUser(user.handle, (u) => ({ ...u, admin: true }));
  refresh();
  redirect("/admin");
});

export async function moderate(form: FormData) {
  const user = await member();
  const act = String(form.get("act"));
  if (!user.admin && !(user.mod && ["hide", "show", "dismiss", "skill-publish", "skill-delete"].includes(act))) throw new UserError("Only admins can do that.");
  const slug = String(form.get("slug") ?? "");
  const patch = (p: Partial<Game>) => updateGame(slug, (g) => ({ ...g, ...p }));
  if (act === "hide") await patch({ hidden: true });
  if (act === "show") await patch({ hidden: false });
  if (act === "feature") await patch({ featured: true });
  if (act === "unfeature") await patch({ featured: false });
  if (act === "dismiss") await updateDoc<Report[]>("reports", (all) => (all ?? []).filter((r) => r.id !== form.get("id")));
  if (act === "skill-publish") {
    let by = "";
    await updateItem<Skill>("skills", slug, (s) => { if (s && !s.live) by = s.by; return s && { ...s, live: true }; });
    if (by) await notify(by, { kind: "skill", slug });
  }
  if (act === "skill-delete") await updateItem<Skill>("skills", slug, () => null);
  if (act === "ban") {
    const handle = String(form.get("handle") ?? "").trim().toLowerCase().replace(/^@/, "");
    const target = /^[a-z0-9_]{3,20}$/.test(handle) ? await getDoc<User>(`users/${handle}`) : null;
    if (target && !target.admin) {
      await editUser(handle, (u) => ({ ...u, banned: true, mod: false, session: u.session + 1 }));
      if (target.mod) await updateDoc<string[]>("team", (t) => (t ?? []).filter((h) => h !== handle));
      for (const g of await gamesBy(handle)) await updateGame(g.slug, (x) => ({ ...x, hidden: true }));
      await dropSkills(handle);
      for (const s of target.reviewed) await dropReview(s, handle);
      for (const s of target.commented ?? []) await dropComments(s, (c) => c.handle === handle);
    }
  }
  refresh();
}

export const addModerator: Action = async (_, form) => guard(async () => {
  await admin();
  const handle = text(form, "handle", 21, "Username").toLowerCase().replace(/^@/, "");
  const target = validHandle(handle) ? await getDoc<User>(`users/${handle}`) : null;
  if (!target || target.banned) throw new UserError("Nobody has that username. They need to create an account first.");
  if (target.admin) throw new UserError(`${target.name} is an admin and can already do everything.`);
  await editUser(handle, (u) => ({ ...u, mod: true }));
  await updateDoc<string[]>("team", (t) => [...new Set([...(t ?? []), handle])]);
  refresh();
  return { ok: `${target.name} is now a moderator.` };
});

export async function removeModerator(form: FormData) {
  await admin();
  const handle = String(form.get("handle"));
  if (!validHandle(handle)) return;
  if (await getDoc(`users/${handle}`)) await editUser(handle, (u) => ({ ...u, mod: false }));
  await updateDoc<string[]>("team", (t) => (t ?? []).filter((h) => h !== handle));
  refresh();
}

export const savePick: Action = async (_, form) => guard(async () => {
  await admin();
  const kind = form.get("kind") === "month" ? "month" : "day";
  const key = String(form.get("when") ?? "");
  const valid = kind === "day" ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-(0[1-9]|1[0-2])$/;
  if (!valid.test(key) || Number.isNaN(Date.parse(key))) throw new UserError(`Choose a ${kind}.`);
  if (key < today().slice(0, key.length)) throw new UserError(`That ${kind} has already passed.`);
  const game = await getGame(String(form.get("slug")));
  if (!game || game.hidden) throw new UserError("Choose a game that's visible on the site.");
  const note = text(form, "note", 160, undefined);
  await updateDoc<Picks>("picks", (p) => {
    const cur = p ?? { day: {}, month: {} };
    return { ...cur, [kind]: { ...cur[kind], [key]: { slug: game.slug, note } } };
  });
  // Scheduled picks stay secret until their day.
  if (key === today().slice(0, key.length)) await notify(game.maker, { kind, slug: game.slug });
  refresh();
  return { ok: `${game.title} is saved as game of the ${kind}.` };
});

export async function removePick(form: FormData) {
  await admin();
  const kind = form.get("kind") === "month" ? "month" : "day";
  await updateDoc<Picks>("picks", (p) => {
    const cur = p ?? { day: {}, month: {} };
    const left = { ...cur[kind] };
    delete left[String(form.get("when"))];
    return { ...cur, [kind]: left };
  });
  refresh();
}

export const savePost: Action = async (_, form) => guard(async () => {
  const user = await admin();
  const kind = form.get("kind") === "guide" ? "guide" : "blog";
  const title = text(form, "title", 100, "Title");
  const old = String(form.get("slug") ?? "");
  const slug = old || slugify(title);
  if (!old && (await getPosts(kind)).some((p) => p.slug === slug)) throw new UserError("There is already a post with that title.");
  const post: Post = {
    slug, kind, title, summary: text(form, "summary", 200, "Summary"), body: text(form, "body", 60000, "Text"),
    author: user.name, date: Date.now(),
  };
  await updateDoc<Post[]>("posts", (all) => {
    const was = all?.find((p) => p.slug === slug && p.kind === kind);
    return [{ ...post, date: was?.date ?? post.date, author: was?.author ?? post.author }, ...(all ?? []).filter((p) => p !== was)];
  });
  refresh();
  redirect(`/${kind === "guide" ? "guides" : "blog"}/${slug}`);
});

export async function deletePost(form: FormData) {
  await admin();
  await updateDoc<Post[]>("posts", (all) => (all ?? []).filter((p) => !(p.slug === form.get("slug") && p.kind === form.get("kind"))));
  refresh();
}
