// Everything moderators and admins can do. The admin page and the MCP tools both use these, so they always agree.
import "server-only";
import { editUser, gamesBy } from "./action-kit";
import { isStaff, type User } from "./auth";
import { alert } from "./email";
import { dropSavers, tellFans } from "./fans";
import type { Held } from "./fair";
import { getGame, refreshComments, refreshRating, updateGame, type Comment, type Report, type Review } from "./games";
import { validHandle } from "./messages";
import { notify } from "./notes";
import { today, type Picks } from "./picks";
import { getPosts, type Post } from "./posts";
import { slugify } from "./publish";
import { logDecision } from "./queue";
import { allSkills, dropSkills, type Skill } from "./skills";
import { statsKey } from "./stats";
import { deleteDoc, getDoc, updateDoc, updateItem, UserError } from "./store";
import { removeAllFiles } from "./upload";

const needStaff = (u: User) => { if (!isStaff(u)) throw new UserError("Only moderators can do that."); };
const needAdmin = (u: User) => { if (!u.admin) throw new UserError("Only admins can do that."); };
const find = async (slug: string) => { const g = await getGame(slug); if (!g) throw new UserError("There is no game with that slug."); return g; };
const cleanHandle = (h: string) => h.trim().toLowerCase().replace(/^@/, "");

/* ---------- Games ---------- */

export type Verdict = "approve" | "changes" | "reject";
/** Approves a new game, asks for changes, or turns it down. The last two need a reason, which the developer sees. */
export async function reviewGame(user: User, slug: string, to: Verdict, message = "") {
  needStaff(user);
  const game = await find(slug), note = message.trim().slice(0, 1000), now = Date.now();
  if (!game.review) throw new UserError("This game isn't waiting for review any more.");
  if (game.maker === user.handle && !user.admin) throw new UserError("Someone else on the team has to review your own game.");
  if (to !== "approve" && !note) throw new UserError("Tell the developer why. They see what you write here.");
  if (to === "approve") {
    await updateGame(slug, ({ review: _done, ...g }) => ({ ...g, hidden: false, created: now, updated: now }));
    await notify(game.maker, { kind: "approved", slug });
    tellFans(game, "release");
    if (game.from) await notify((await getGame(game.from))?.maker ?? "", { kind: "remix", slug, by: game.maker });
  } else {
    const state = to === "changes" ? "changes" : "rejected";
    await updateGame(slug, (g) => ({ ...g, hidden: true, review: { state, note, at: now } }));
    await notify(game.maker, { kind: state, slug });
  }
  await logDecision({ by: user.handle, slug, title: game.title, what: to === "approve" ? "approved" : to === "changes" ? "asked for changes to" : "turned down" });
}
export async function hideGame(user: User, slug: string, on: boolean) {
  needStaff(user);
  const game = await find(slug);
  if (game.review) throw new UserError("This game is in review. Approve it or turn it down instead.");
  await updateGame(slug, (g) => ({ ...g, hidden: on }));
  await logDecision({ by: user.handle, slug, title: game.title, what: on ? "hid" : "showed" });
}
/** The developer hears about it the first time. */
export async function featureGame(user: User, slug: string, on: boolean) {
  needAdmin(user);
  const game = await find(slug);
  if (on && game.hidden) throw new UserError("Only public games can be featured.");
  await updateGame(slug, (g) => ({ ...g, featured: on }));
  if (on && !game.featured) await notify(game.maker, { kind: "featured", slug });
  await logDecision({ by: user.handle, slug, title: game.title, what: on ? "featured" : "stopped featuring" });
}
/** An admin's own words about a game they like. Picking it also features it. An empty note takes the pick away. */
export async function pickGame(user: User, slug: string, text: string) {
  needAdmin(user);
  const note = text.replace(/\s+/g, " ").trim().slice(0, 160), game = await find(slug);
  if (!note) return updateGame(slug, ({ pick: _, ...g }) => g);
  if (game.hidden) throw new UserError("Only public games can be picked.");
  await updateGame(slug, (g) => ({ ...g, pick: { note, by: user.handle, name: user.name, at: Date.now() } }));
  if (!game.featured) await featureGame(user, slug, true);
}
/** For the game's own developer and for admins. Gone for good. */
export async function removeGame(user: User, slug: string) {
  const game = await find(slug);
  if (game.maker !== user.handle && !user.admin) throw new UserError("You can only delete your own games.");
  await updateGame(slug, () => null);
  await removeAllFiles(slug);
  await deleteDoc(`reviews/${slug}`);
  await deleteDoc(`comments/${slug}`);
  await deleteDoc(statsKey(slug));
  await dropSavers(slug);
  if (game.maker !== user.handle) await logDecision({ by: user.handle, title: game.title, what: "deleted" });
}

/* ---------- Ratings, reviews and comments ---------- */

export async function dropReview(slug: string, handle: string) {
  if (!(await getDoc(`reviews/${slug}`))) return;
  await updateDoc<Review[]>(`reviews/${slug}`, (all) => (all ?? []).filter((r) => r.handle !== handle));
  await refreshRating(slug);
}

/** Removes matching comments. One that others have answered leaves a placeholder, so their replies stay. */
export async function dropComments(slug: string, match: (c: Comment) => boolean) {
  if (!(await getDoc(`comments/${slug}`))) return;
  await updateDoc<Comment[]>(`comments/${slug}`, (all) => {
    const left = (all ?? []).filter((c) => !c.parent || !match(c));
    const answered = new Set(left.map((c) => c.parent));
    return left.flatMap((c) => !match(c) && !c.gone ? [c] : answered.has(c.id) ? [{ id: c.id, handle: "", name: "", text: "", at: c.at, gone: true }] : []);
  });
  await refreshComments(slug);
}

/** Lets a held rating count. */
export async function approveRating(user: User, slug: string, handle: string) {
  needStaff(user);
  const game = await find(slug);
  if (handle === user.handle) throw new UserError("Someone else on the team has to approve your own rating.");
  const same = (h: Held) => h.slug === slug && h.handle === handle;
  if (!(await getDoc<Held[]>("held"))?.some((h) => same(h) && !h.ok)) throw new UserError("That rating isn't waiting.");
  await updateDoc<Held[]>("held", (all) => (all ?? []).map((h) => (same(h) ? { ...h, ok: true } : h)));
  await refreshRating(slug);
  await notify(game.maker, { kind: "review", slug, by: handle });
  await logDecision({ by: user.handle, slug, title: game.title, what: `approved ${handle}'s rating of` });
}
/** People can remove their own review. Moderators can remove anyone's. */
export async function removeReview(user: User, slug: string, name: string) {
  const game = await find(slug), handle = cleanHandle(name);
  if (handle !== user.handle) needStaff(user);
  if (!(await getDoc<Review[]>(`reviews/${slug}`))?.some((r) => r.handle === handle)) throw new UserError("There is no review by that person.");
  await dropReview(slug, handle);
  if (await getDoc(`users/${handle}`)) await editUser(handle, (u) => ({ ...u, reviewed: u.reviewed.filter((s) => s !== slug) }));
  if (handle !== user.handle) await logDecision({ by: user.handle, slug, title: game.title, what: `deleted ${handle}'s review of` });
}
export async function removeComment(user: User, slug: string, id: string) {
  const game = await find(slug);
  const comment = (await getDoc<Comment[]>(`comments/${slug}`))?.find((c) => c.id === id && !c.gone);
  if (!comment) throw new UserError("That comment is gone.");
  if (comment.handle !== user.handle) needStaff(user);
  await dropComments(slug, (c) => c.id === id);
  if (comment.handle !== user.handle) await logDecision({ by: user.handle, slug, title: game.title, what: `deleted a comment by ${comment.handle} on` });
}

/* ---------- Reports and skills ---------- */

export async function closeReport(user: User, id: string) {
  needStaff(user);
  if (!(await getDoc<Report[]>("reports"))?.some((r) => r.id === id)) throw new UserError("That report is already closed.");
  await updateDoc<Report[]>("reports", (all) => (all ?? []).filter((r) => r.id !== id));
}
export async function decideSkill(user: User, slug: string, approve: boolean) {
  needStaff(user);
  const skill = (await allSkills()).find((s) => s.slug === slug && !s.live);
  if (!skill) throw new UserError("That skill isn't waiting for review.");
  await updateItem<Skill>("skills", slug, (s) => (approve ? s && { ...s, live: true } : null));
  if (approve) await notify(skill.by, { kind: "skill", slug });
  if (validHandle(skill.by)) await alert(skill.by, "status", approve ? { subject: `Your skill ${skill.title} is approved`, lines: [`${skill.title} is now listed, so anyone can install it.`], button: ["See your skill", `/skills/${slug}`] }
    : { subject: `Your skill ${skill.title} wasn't added`, lines: [`A moderator looked at ${skill.title} and decided not to list it.`, "You're welcome to share another one."], button: ["Read the rules", "/rules"] });
  await logDecision({ by: user.handle, title: skill.title, what: approve ? "approved the skill" : "deleted the skill" });
}

/* ---------- Admins only: picks, posts, the team and accounts ---------- */

export async function setPick(user: User, kind: "day" | "month", when: string, slug: string, note = "") {
  needAdmin(user);
  const valid = kind === "day" ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-(0[1-9]|1[0-2])$/;
  if (!valid.test(when) || Number.isNaN(Date.parse(when))) throw new UserError(`Choose a ${kind}, written as ${kind === "day" ? "2027-01-31" : "2027-01"}.`);
  if (when < today().slice(0, when.length)) throw new UserError(`That ${kind} has already passed.`);
  const game = await getGame(slug);
  if (!game || game.hidden) throw new UserError("Choose a game that's visible on the site.");
  await updateDoc<Picks>("picks", (p) => {
    const cur = p ?? { day: {}, month: {} };
    return { ...cur, [kind]: { ...cur[kind], [when]: { slug, note: note.trim().slice(0, 160) } } };
  });
  // Scheduled picks stay secret until their day. Then announcePicks tells the developer.
  if (when === today().slice(0, when.length)) await announce(kind, when, slug);
  return game;
}
/** Tells a developer about a pick once. */
async function announce(kind: "day" | "month", when: string, slug: string) {
  const game = await getGame(slug), key = `${when}:${slug}`;
  let first = false;
  await updateDoc<Record<string, string>>("picks-told", (t) => { first = t?.[kind] !== key; return { ...t, [kind]: key }; });
  if (!first || !game || game.hidden) return false;
  await notify(game.maker, { kind, slug });
  return true;
}
/** Runs every morning. A game of the month is announced on the first day of its month. */
export async function announcePicks() {
  const picks = await getDoc<Picks>("picks"), day = today(), month = day.slice(0, 7);
  const a = picks?.day[day], b = day.endsWith("-01") ? picks?.month[month] : undefined;
  return [a && (await announce("day", day, a.slug)) ? `game of the day ${a.slug}` : "", b && (await announce("month", month, b.slug)) ? `game of the month ${b.slug}` : ""].filter(Boolean).join(", ") || "nothing to announce";
}
export async function dropPick(user: User, kind: "day" | "month", when: string) {
  needAdmin(user);
  await updateDoc<Picks>("picks", (p) => {
    const cur = p ?? { day: {}, month: {} };
    const left = { ...cur[kind] };
    delete left[when];
    return { ...cur, [kind]: left };
  });
}

/** Writes a new post, or changes the one with this slug. */
export async function writePost(user: User, post: { kind: Post["kind"]; title: string; summary: string; body: string; slug?: string }) {
  needAdmin(user);
  const { kind, title, summary, body } = post;
  if (!title || !summary || !body) throw new UserError("A post needs a title, a summary and a text.");
  const slug = post.slug || slugify(title), posts = await getPosts(kind), old = posts.find((p) => p.slug === slug);
  if (!post.slug && old) throw new UserError("There is already a post with that title.");
  if (post.slug && (!old || old.builtIn)) throw new UserError(old ? "This article ships with the site and can't be changed here." : "There is no post with that slug.");
  await updateDoc<Post[]>("posts", (all) => {
    const was = all?.find((p) => p.slug === slug && p.kind === kind);
    return [{ slug, kind, title, summary, body, date: was?.date ?? Date.now(), author: was?.author ?? user.name }, ...(all ?? []).filter((p) => p !== was)];
  });
  return slug;
}
export async function removePost(user: User, kind: string, slug: string) {
  needAdmin(user);
  if (!(await getDoc<Post[]>("posts"))?.some((p) => p.slug === slug && p.kind === kind)) throw new UserError("There is no post with that slug that can be deleted.");
  await updateDoc<Post[]>("posts", (all) => (all ?? []).filter((p) => !(p.slug === slug && p.kind === kind)));
}

export async function addModerator(user: User, name: string) {
  needAdmin(user);
  const handle = cleanHandle(name);
  const target = validHandle(handle) ? await getDoc<User>(`users/${handle}`) : null;
  if (!target || target.banned) throw new UserError("Nobody has that username. They need to create an account first.");
  if (target.admin) throw new UserError(`${target.name} is an admin and can already do everything.`);
  await editUser(handle, (u) => ({ ...u, mod: true }));
  await updateDoc<string[]>("team", (t) => [...new Set([...(t ?? []), handle])]);
  await logDecision({ by: user.handle, title: handle, what: "made a moderator of" });
  return target.name;
}
export async function removeModerator(user: User, name: string) {
  needAdmin(user);
  const handle = cleanHandle(name);
  if (!(await getDoc<string[]>("team"))?.includes(handle)) throw new UserError("That person isn't a moderator.");
  if (await getDoc(`users/${handle}`)) await editUser(handle, (u) => ({ ...u, mod: false }));
  await updateDoc<string[]>("team", (t) => (t ?? []).filter((h) => h !== handle));
  await logDecision({ by: user.handle, title: handle, what: "removed as moderator:" });
}
/** Signs the person out for good, hides their games and removes their reviews, comments and skills. */
export async function closeAccount(user: User, name: string) {
  needAdmin(user);
  const handle = cleanHandle(name);
  const target = validHandle(handle) ? await getDoc<User>(`users/${handle}`) : null;
  if (!target || target.banned) throw new UserError("There is no open account with that username.");
  if (target.admin) throw new UserError("An admin's account can't be closed here.");
  await editUser(handle, (u) => ({ ...u, banned: true, mod: false, session: u.session + 1 }));
  if (target.mod) await updateDoc<string[]>("team", (t) => (t ?? []).filter((h) => h !== handle));
  for (const g of await gamesBy(handle)) await updateGame(g.slug, (x) => ({ ...x, hidden: true }));
  await dropSkills(handle);
  for (const s of target.reviewed) await dropReview(s, handle);
  for (const s of target.commented ?? []) await dropComments(s, (c) => c.handle === handle);
  await logDecision({ by: user.handle, title: handle, what: "closed the account of" });
}
