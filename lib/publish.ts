// Publishing and updating games. Used by the website forms and by connected AI apps (app/mcp).
import "server-only";
import { randomUUID } from "node:crypto";
import { limit, type User } from "./auth";
import { addGame, allGames, getGame, sameModel, updateGame, type Game } from "./games";
import { alert } from "./email";
import { tellFans } from "./fans";
import { dropUpload, takeUpload } from "./incoming";
import { notify } from "./notes";
import { canRemix, readCode } from "./remix";
import { GENRES, MAX_GAME_MB, MAX_SHOTS, TOOLS, type Genre } from "./site";
import { deleteFiles, UserError } from "./store";
import { readGameFiles, removeAllFiles, removeVersion, saveCover, saveClip, saveGameFiles, saveImage, saveShot } from "./upload";
import { tellTeam } from "./team";
import { readVideo } from "./video";

export const text = (form: FormData, key: string, max: number, label?: string) => {
  const v = String(form.get(key) ?? "").replace(/\r\n/g, "\n").trim();
  if (label && !v) throw new UserError(`${label} is missing.`);
  if (v.length > max) throw new UserError(`${label ?? "That text"} is too long. The limit is ${max} characters.`);
  return v;
};
export const file = (form: FormData, key: string) => {
  const f = form.get(key);
  return f instanceof File && f.size ? f : null;
};
/** Files that were uploaded before the form, as "field:id". Agents send the game's id as "upload". */
const uploads = (form: FormData) => [...form.getAll("sent").map((v) => String(v).split(":")), ...(form.get("upload") ? [["file", String(form.get("upload"))]] : [])]
  .filter(([field]) => ["file", "clip", "cover", "shots"].includes(field)).slice(0, MAX_SHOTS + 3);
/** Puts those files in the form, as if they came with it. */
async function collect(user: User, form: FormData) {
  for (const [field, id] of uploads(form)) {
    if (field !== "shots") form.delete(field);
    form.append(field, await takeUpload(user, id));
  }
}
const done = (user: User, form: FormData) => Promise.all(uploads(form).map(([, id]) => dropUpload(user, id)));
export const link = (v: string) => {
  if (!v) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (u.protocol === "https:" && u.hostname.includes(".")) return u.href;
  } catch {}
  throw new UserError("That link doesn't work. It should start with https://");
};

function readFields(form: FormData) {
  const genre = String(form.get("genre"));
  const tool = String(form.get("tool"));
  if (!GENRES.includes(genre as Genre)) throw new UserError("Pick a genre.");
  if (!TOOLS.includes(tool as never)) throw new UserError("Pick the AI you used.");
  return {
    title: text(form, "title", 40, "Title"),
    tagline: text(form, "tagline", 90, "Short description"),
    description: text(form, "description", 3000),
    controls: text(form, "controls", 300, "How to play"),
    prompt: text(form, "prompt", 6000),
    genre: genre as Genre,
    tool,
    model: text(form, "model", 40),
    touch: form.get("touch") === "on",
    remix: form.get("remix") === "yes" && form.get("source") !== "link",
  };
}
/** Fields added later. Left out when the form didn't have them, so apps that don't know about them change nothing. */
function extras(form: FormData): Partial<Game> {
  const out: Partial<Game> = {};
  if (form.has("video")) {
    const given = text(form, "video", 300);
    const video = given ? readVideo(given) : "";
    if (video === null) throw new UserError("The video needs to be a YouTube or Vimeo link.");
    out.video = video;
  }
  if (form.has("services")) {
    const all = text(form, "services", 400, "").split(/[,\n]/).map((s) => s.trim().slice(0, 40)).filter(Boolean);
    out.services = all.filter((s, i) => all.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i).slice(0, 12);
  }
  return out;
}
const newId = (n = 0) => `${Date.now().toString(36)}${n}`;
async function saveVideo(form: FormData, slug: string, old?: string): Promise<{ clip?: string }> {
  const added = file(form, "clip");
  if (!added && form.get("drop_clip") !== "on") return {};
  const clip = added ? newId() : undefined;
  if (added) await saveClip(slug, clip!, added);
  if (old) await deleteFiles(`clips/${slug}/${old}`);
  return { clip };
}
/** Saves new screenshots and drops the ones ticked for removal. */
async function saveShots(form: FormData, slug: string, old: string[] = []): Promise<{ shots?: string[] }> {
  const added = form.getAll("shots").filter((f): f is File => f instanceof File && f.size > 0);
  const drop = form.getAll("drop").map(String);
  if (!added.length && !drop.length) return {};
  const kept = old.filter((id) => !drop.includes(id));
  if (kept.length + added.length > MAX_SHOTS) throw new UserError(`A game can have ${MAX_SHOTS} screenshots.`);
  const names = added.map((_, i) => newId(i));
  await Promise.all(added.map((f, i) => saveShot(slug, names[i], f)));
  for (const id of old.filter((x) => drop.includes(x))) await deleteFiles(`shots/${slug}/${id}`);
  return { shots: [...kept, ...names] };
}

export const slugify = (title: string) =>
  title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "game";

export async function publishGame(user: User, form: FormData): Promise<string> {
  const fields = readFields(form);
  fields.model = sameModel(fields.model, await allGames());
  if (form.get("rights") !== "on") throw new UserError("Confirm that the game is yours to share.");
  const asLink = form.get("source") === "link";
  const url = asLink ? link(text(form, "url", 300, "Link")) : undefined;
  await collect(user, form);
  const files = asLink ? null : await readGameFiles(file(form, "file"), form.get("source") === "paste" ? String(form.get("code") ?? "") : "");
  const from = String(form.get("from") ?? "");
  if (from) {
    const original = await getGame(from);
    if (!canRemix(original)) throw new UserError("That game can't be remixed any more.");
    if (fields.title.toLowerCase() === original.title.toLowerCase()) throw new UserError(`Give your remix its own name, so people can tell it from ${original.title}.`);
    const before = (await readCode(original))["index.html"];
    // Browsers change line endings when code is pasted into a form.
    const same = (x: Uint8Array) => Buffer.from(x).toString().replace(/\s+/g, " ").trim();
    if (files && before && Object.keys(files).length === 1 && same(files["index.html"]) === same(before))
      throw new UserError(`That's still the same code as ${original.title}. Change something first.`);
  }
  await limit("submit", 10, 60, user.handle);

  const now = Date.now();
  const taken = new Set((await allGames()).map((g) => g.slug));
  const base = slugify(fields.title);
  const slug = taken.has(base) || base === "game" ? `${base}-${randomUUID().slice(0, 5)}` : base;
  const cover = file(form, "cover");
  const game: Game = {
    slug, ...fields, ...extras(form), maker: user.handle, makerName: user.name, created: now, updated: now,
    kind: asLink ? "link" : "hosted", url, version: 1, ratingSum: 0, ratingCount: 0, hidden: true, ...(from ? { from } : {}),
  };
  // Claim the address first, hidden, so two people submitting "Snake" at once can't share a folder.
  await addGame(game);
  try {
    if (files) await saveGameFiles(slug, 1, files);
    if (cover) await saveCover(slug, 1, cover);
    const media = { ...(await saveShots(form, slug)), ...(await saveVideo(form, slug)) };
    await updateGame(slug, (g) => ({ ...g, ...media, ...(user.admin ? { hidden: false } : { review: { state: "waiting" as const, at: now } }), ...(cover ? { cover: 1 } : {}) }));
  } catch (e) {
    await updateGame(slug, () => null);
    await removeAllFiles(slug);
    throw e;
  }
  await done(user, form);
  if (from && user.admin) await notify((await getGame(from))?.maker ?? "", { kind: "remix", slug, by: user.handle });
  if (user.admin) tellFans(game, "release");
  else {
    await alert(user.handle, "status", { subject: `We got ${game.title}`, lines: [`Thanks for sending ${game.title}. A moderator looks at it before it goes public, and you'll get an email when it's decided.`, "Until then only you can see its page. You can still update the game and add images and a video."], button: ["Open the game's page", `/games/${slug}`] });
    tellTeam(`${game.title} by ${user.name} is waiting for review.`, user.handle);
  }
  return slug;
}

export async function ownGame(slug: string, user: User) {
  const game = await getGame(slug);
  if (!game || (game.maker !== user.handle && !user.admin)) throw new UserError("You can only change your own games.");
  return game;
}

export async function changeGame(user: User, form: FormData): Promise<string> {
  const slug = String(form.get("slug"));
  const game = await ownGame(slug, user);
  const patch: Partial<Game> = { ...readFields(form), ...extras(form) };
  patch.model = sameModel(patch.model ?? "", await allGames());
  const asLink = form.get("source") === "link";
  if (asLink) Object.assign(patch, { kind: "link", url: link(text(form, "url", 300, "Address of your game")) });
  const code = form.get("source") === "paste" ? String(form.get("code") ?? "") : "";
  await collect(user, form);
  const upload = form.get("source") === "file" ? file(form, "file") : null;
  const replace = !!(code.trim() || upload);
  if (game.kind === "link" && !asLink && !replace) throw new UserError("Add the game file, or choose Open my own site.");
  if (replace) {
    Object.assign(patch, { kind: "hosted", url: undefined });
    await limit("submit", 30, 60, user.handle);
    const files = await readGameFiles(upload, code);
    patch.version = game.version + 1;
    await saveGameFiles(slug, patch.version, files);
  }
  // Fixing a typo in the text doesn't move a game up in "Recently updated". Changing the game does.
  if (replace || (patch.url && patch.url !== game.url)) patch.updated = Date.now();
  Object.assign(patch, await saveShots(form, slug, game.shots), await saveVideo(form, slug, game.clip));
  const cover = file(form, "cover");
  if (cover) {
    patch.cover = (game.cover ?? 0) + 1;
    await saveCover(slug, patch.cover, cover);
  }
  // Ten small fixes in a day are one piece of news.
  const news = !!patch.updated && !game.hidden && Date.now() - Math.max(game.told ?? 0, game.created) > 3 * 864e5;
  if (news) patch.told = Date.now();
  // Saving a game that was sent back puts it in line again.
  await updateGame(slug, (g) => ({ ...g, ...patch, ...(g.review?.state === "changes" ? { review: { ...g.review, state: "waiting" as const, at: Date.now() } } : {}) }));
  if (game.review?.state === "changes") tellTeam(`${patch.title} by ${game.makerName} has been changed and is waiting for review again.`, user.handle);
  if (replace) await removeVersion(slug, game.version);
  await done(user, form);
  if (news) tellFans(game, "update");
  return slug;
}

/** Changes only what was sent. Names match the publish_game tool. */
export async function patchGame(user: User, slug: string, sent: Record<string, string | undefined>, upload?: File) {
  const g = await ownGame(slug, user);
  const file = upload || sent.upload;
  if ((file || sent.html) && g.kind !== "hosted") throw new UserError("This game is hosted elsewhere, so update it there.");
  if (sent.url && (file || sent.html)) throw new UserError("Send either the game file or url, not both.");
  const yes = (v: string | undefined, now?: boolean) => (v === undefined ? !!now : /^(yes|true|on|1)$/i.test(v));
  const form = new FormData();
  const set = { slug, title: sent.title ?? g.title, tagline: sent.tagline ?? g.tagline, genre: sent.genre ?? g.genre, tool: sent.made_with ?? g.tool, model: sent.model ?? g.model ?? "",
    controls: sent.controls ?? g.controls, description: sent.description ?? g.description, prompt: sent.prompt ?? g.prompt, url: sent.url?.trim() ?? g.url ?? "",
    remix: yes(sent.allow_remixes, g.remix) ? "yes" : "no", code: sent.html ?? "", upload: sent.upload ?? "", source: file ? "file" : sent.html ? "paste" : sent.url || g.kind === "link" ? "link" : "paste" };
  for (const [k, v] of Object.entries(set)) form.set(k, v);
  if (yes(sent.works_on_phones, g.touch)) form.set("touch", "on");
  if (sent.services !== undefined) form.set("services", sent.services);
  if (upload) form.set("file", upload);
  return changeGame(user, form);
}

/** One cover, screenshot or video sent by the developer's agent. */
export async function addMedia(user: User, slug: string, type: string, f: File, replace: boolean) {
  const game = await ownGame(slug, user);
  await limit("media", 60, 60, user.handle);
  if (type === "cover") {
    const cover = (game.cover ?? 0) + 1;
    await saveImage(`covers/${slug}/${cover}`, f);
    await updateGame(slug, (g) => ({ ...g, cover }));
  } else if (type === "screenshot") {
    const old = replace ? [] : game.shots ?? [];
    if (old.length >= MAX_SHOTS) throw new UserError(`The game already has ${MAX_SHOTS} screenshots. Add replace=yes to the first one to start over.`);
    const id = newId();
    await saveShot(slug, id, f);
    await updateGame(slug, (g) => ({ ...g, shots: [...(replace ? [] : g.shots ?? []), id].slice(0, MAX_SHOTS) }));
    if (replace) for (const x of game.shots ?? []) await deleteFiles(`shots/${slug}/${x}`);
  } else if (type === "video") {
    const clip = newId();
    await saveClip(slug, clip, f);
    await updateGame(slug, (g) => ({ ...g, clip }));
    if (game.clip) await deleteFiles(`clips/${slug}/${game.clip}`);
  } else throw new UserError("type must be cover, screenshot or video.");
}
/** What an agent needs to send media for one game. */
export const mediaHelp = (origin: string, code: string) => ({
  cover: "One 16:9 image, 1280x720 or larger, JPG, PNG or WebP.",
  screenshots: `Up to ${MAX_SHOTS}, same format, one per request, best first.`,
  video: `One gameplay video, 10 to 30 seconds, 16:9, MP4 (H.264) or WebM, ${MAX_GAME_MB} MB at most. Under 20 MB starts faster. It plays without sound.`,
  send_each_file_with: `curl -sS -X POST ${origin}/publish/media -H "Authorization: Bearer ${code}" -F "type=screenshot" -F "file=@shot-1.jpg"`,
  files_over_4_mb: `One request carries about 4 MB. For a bigger file, get a link first: curl -sS -X POST ${origin}/publish/file -H "Authorization: Bearer ${code}" --form-string "name=video.mp4". Send the file as the answer explains, then use --form-string "upload=THE ID" instead of the file line above.`,
  types: "cover, screenshot or video. Add -F \"replace=yes\" to the first screenshot to remove the old ones.",
});

/** Where a game stands, in words an agent understands. */
export const statusOf = (g: Game) => g.review ? { status: { waiting: "under_review", changes: "changes_needed", rejected: "turned_down" }[g.review.state], ...(g.review.note && g.review.state !== "waiting" ? { moderator_message: g.review.note } : {}) } : { status: g.hidden ? "hidden" : "public" };
export const REVIEW_NOTE = "A moderator looks at every new game before it's public. Until then only the developer can see the page. They get a notification when it's decided.";
