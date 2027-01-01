// Games an admin adds for someone who posted them on X. They belong to an unclaimed account that nobody can sign in to,
// until the person behind the X account claims it.
import "server-only";
import { createHmac } from "node:crypto";
import sharp from "sharp";
import { editUser, gamesBy } from "./action-kit";
import { limit, same, sign, type User } from "./auth";
import { allGames, updateGame } from "./games";
import { link, publishGame } from "./publish";
import { logDecision } from "./queue";
import { claimHandle, GENRES, SITE, siteUrl, TOOLS } from "./site";
import { dropReview } from "./staff";
import { deleteDoc, getDoc, updateDoc, UserError } from "./store";
import { getPicture, lookAt, readPost } from "./xpost";

const needAdmin = (u: User) => { if (!u.admin) throw new UserError("Only admins can do that."); };
/** X names that were claimed, and by whom. Also keeps us from adding games for people who have an account here. */
type Claimed = Record<string, string>;
export const claimedBy = async (x: string) => (await getDoc<Claimed>("claimed"))?.[x.toLowerCase()];
export const validX = (x: string) => /^\w{1,15}$/.test(x);
export const getUnclaimed = async (x: string) => (validX(x) ? getDoc<User>(`users/${claimHandle(x)}`) : null);

/** Cuts at a word, so it fits a field. */
const fit = (s: string, max: number) => { const t = s.replace(/\s+/g, " ").trim(); return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…`; };
const place = (u: string) => { try { const { hostname, pathname, search } = new URL(u); return hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "") + search; } catch { return u; } };

export type Draft = { post: string; handle: string; name: string; text: string; url: string; title: string; tagline: string; genre: string; tool: string; image: string; warn?: string };

/** What we can fill in from the post and the game's own page. The admin checks it before anything is public. */
export async function draftFromPost(user: User, address: string): Promise<Draft> {
  needAdmin(user);
  const post = await readPost(address), owner = await claimedBy(post.handle);
  if (owner) throw new UserError(`@${post.handle} has an account here (${owner}), so only they can add their games.`);
  const pages = (await Promise.all(post.links.slice(0, 4).map((l) => lookAt(l).catch(() => null)))).filter((p) => p !== null);
  const page = pages.find((p) => !/(^|\.)(x|twitter|youtube|github)\.com$|^youtu\.be$/.test(new URL(p.url).hostname));
  const words = `${post.text} ${page?.title ?? ""} ${page?.description ?? ""}`.toLowerCase();
  const said = post.text.replace(/https?:\/\/\S+|pic\.(twitter|x)\.com\S*/g, "").trim();
  const there = page && (await allGames()).find((g) => g.url && place(g.url) === place(page.url));
  return {
    post: post.url, handle: post.handle, name: post.name, text: post.text, url: page?.url ?? "", image: page?.image ?? "",
    title: fit((page?.title ?? "").split(/\s[|–—·-]\s/)[0], 40),
    tagline: fit(page?.description || said.split(/\n|(?<=[.!?])\s/)[0] || "", 90),
    genre: [...GENRES].sort((a, b) => b.length - a.length).find((g) => words.includes(g.toLowerCase())) ?? "",
    tool: TOOLS.find((t) => t !== "Other" && new RegExp(`\\b${t.replace(/[^\w ]/g, ".")}\\b`, "i").test(words)) ?? "",
    warn: there ? `This game is already here: ${there.title}.` : page ? undefined : "The post has no link to a game, so add its address below.",
  };
}

/** Publishes a link to the game. We never copy it, because its developer hasn't agreed to that. */
export async function addFromPost(user: User, form: FormData) {
  needAdmin(user);
  const post = await readPost(String(form.get("post") ?? ""));
  if (await claimedBy(post.handle)) throw new UserError(`@${post.handle} has an account here, so only they can add their games.`);
  const url = link(String(form.get("url") ?? "").trim());
  if (!url) throw new UserError("Add the address of the game.");
  if ((await allGames()).some((g) => g.url && place(g.url) === place(url))) throw new UserError("That game is already on the site.");
  const handle = claimHandle(post.handle);
  // The dash in the name and the empty password make sure that nobody can sign up as, or sign in to, this account.
  const owner = await updateDoc<User>(`users/${handle}`, (cur) => cur ?? { handle, name: post.name, bio: "", link: `https://x.com/${post.handle}`, created: Date.now(), password: "", recovery: "", session: 0, reviewed: [], dmsOff: true, unclaimed: post.handle });
  form.set("source", "link");
  form.set("url", url);
  form.set("rights", "on");
  form.delete("from");
  if (!form.get("controls")) form.set("controls", "Open the game to see its controls.");
  const cover = form.get("cover"), picture = String(form.get("image") ?? "");
  if (!(cover instanceof File && cover.size) && picture) {
    form.delete("cover");
    try {
      const small = await sharp(await getPicture(picture), { limitInputPixels: 50e6 }).resize(1280, 720, { fit: "cover" }).jpeg({ quality: 84 }).toBuffer();
      form.set("cover", new File([new Uint8Array(small)], "cover.jpg", { type: "image/jpeg" }));
    } catch (e) { console.error("addFromPost picture", e); }
  }
  // As an admin's submission it goes public without waiting for review.
  const slug = await publishGame({ ...owner, admin: true }, form);
  await updateGame(slug, (g) => ({ ...g, post: post.url }));
  await logDecision({ by: user.handle, slug, title: String(form.get("title")), what: "added from X:" });
  return { slug, x: post.handle };
}

/* ---------- Claiming ---------- */

const DAYS = 60;
/** A private link that gives the account to whoever opens it. Only for sending to the developer on X. */
export function claimLink(user: User, x: string) {
  needAdmin(user);
  const name = x.toLowerCase(), until = Date.now() + DAYS * 864e5;
  return `${siteUrl()}/claim/${name}?key=${until.toString(36)}.${sign(`claim-link:${name}:${until}`)}`;
}
export const claimMessage = (user: User, x: string, title: string) =>
  `Hi! I added ${title} to ${SITE.name}, a site for games made with AI. It links to your game and has your name on it. It's yours to claim here, so you can edit it and answer reviews: ${claimLink(user, x)}\n\nPlease keep that link to yourself. If you'd rather not be on the site, tell me and I'll remove it.`;
export function goodKey(x: string, key: string) {
  const [until, sig] = key.split("."), at = parseInt(until, 36);
  return !!sig && at > Date.now() && same(sig, sign(`claim-link:${x.toLowerCase()}:${at}`));
}
/** The text someone posts on X to prove that the account is theirs. It only works for the member who asked. */
export const claimCode = (user: User, x: string) => `insert-token-${createHmac("sha256", sign("claim-code")).update(`${x.toLowerCase()}:${user.handle}`).digest("hex").slice(0, 12)}`;

/** Gives someone who signed in with X the games we added for them. Never gets in the way of signing in. */
export async function claimByLogin(user: User, who: { p: string; username?: string }) {
  if (who.p !== "x" || !who.username || !(await getUnclaimed(who.username))) return;
  await claim((await getDoc<User>(`users/${user.handle}`)) ?? user, who.username, { signedIn: true }).catch((e) => console.error("claimByLogin", e));
}
export async function claim(user: User, x: string, proof: { key?: string; post?: string; signedIn?: true }) {
  await limit("claim", 10, 60, user.handle);
  if (!validX(x)) throw new UserError("That isn't an X username.");
  if (proof.signedIn) {
    // They just signed in with this X account, which is the best proof there is.
  } else if (proof.key) {
    if (!goodKey(x, proof.key)) throw new UserError("That link has expired. Prove that the account is yours with a post instead.");
  } else {
    const post = await readPost(proof.post ?? "");
    if (post.handle.toLowerCase() !== x.toLowerCase()) throw new UserError(`That post is by @${post.handle}, not by @${x}.`);
    if (!post.text.includes(claimCode(user, x))) throw new UserError("The code isn't in that post. Copy it again and post it exactly as it is.");
  }
  const name = x.toLowerCase(), from = claimHandle(x);
  // Written first, so two people can't both get it.
  await updateDoc<Claimed>("claimed", (all) => {
    if (all?.[name] && all[name] !== user.handle) throw new UserError("Someone has already claimed this account.");
    return { ...all, [name]: user.handle };
  });
  const old = await getDoc<User>(`users/${from}`), games = await gamesBy(from);
  if (!old && !games.length) throw new UserError("There is nothing left to claim here.");
  for (const g of games) {
    await updateGame(g.slug, (cur) => ({ ...cur, maker: user.handle, makerName: user.name }));
    // Nobody rates their own game.
    if (user.reviewed.includes(g.slug)) await dropReview(g.slug, user.handle);
  }
  const mine = new Set(games.map((g) => g.slug));
  await editUser(user.handle, (u) => ({ ...u, link: u.link || `https://x.com/${old?.unclaimed ?? x}`, reviewed: u.reviewed.filter((s) => !mine.has(s)) }));
  await deleteDoc(`users/${from}`);
  await logDecision({ by: user.handle, title: `@${old?.unclaimed ?? x} on X`, what: "claimed the games of" });
}
