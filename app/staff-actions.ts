"use server";
import { revalidatePath } from "next/cache";
import { getUser, isStaff } from "@/lib/auth";
import type { Held } from "@/lib/fair";
import { getGame, refreshRating, updateGame } from "@/lib/games";
import { notify } from "@/lib/notes";
import { logDecision } from "@/lib/queue";
import { updateDoc } from "@/lib/store";

const refresh = () => revalidatePath("/", "layout");
const staff = async () => { const user = await getUser(); return isStaff(user) ? user : null; };
const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** Approves a new game, asks for changes, or turns it down. The last two need a reason, which the developer sees. */
export async function reviewGame(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const user = await staff();
  const game = await getGame(field(form, "slug"));
  if (!user || !game?.review) return { error: "This game isn't waiting for review any more." };
  if (game.maker === user.handle && !user.admin) return { error: "Someone else on the team has to review your own game." };
  const to = field(form, "to"), note = field(form, "note").slice(0, 1000);
  if (to !== "approve" && !note) return { error: "Tell the developer why. They see what you write here." };
  const now = Date.now();
  if (to === "approve") {
    await updateGame(game.slug, ({ review: _done, ...g }) => ({ ...g, hidden: false, created: now, updated: now }));
    await notify(game.maker, { kind: "approved", slug: game.slug });
    if (game.from) await notify((await getGame(game.from))?.maker ?? "", { kind: "remix", slug: game.slug, by: game.maker });
  } else if (to === "changes" || to === "reject") {
    const state = to === "changes" ? "changes" : "rejected";
    await updateGame(game.slug, (g) => ({ ...g, hidden: true, review: { state, note, at: now } }));
    await notify(game.maker, { kind: state, slug: game.slug });
  } else return {};
  await logDecision({ by: user.handle, slug: game.slug, title: game.title, what: to === "approve" ? "approved" : to === "changes" ? "asked for changes to" : "turned down" });
  refresh();
  return {};
}

/** The developer is done with the changes. Saving the game does the same. */
export async function resubmitGame(form: FormData) {
  const user = await getUser();
  const game = await getGame(field(form, "slug"));
  if (!user || game?.maker !== user.handle || game.review?.state !== "changes") return;
  await updateGame(game.slug, (g) => ({ ...g, review: { ...g.review!, state: "waiting", at: Date.now() } }));
  refresh();
}

/** Hides a public game, or shows it again. */
export async function setHidden(form: FormData) {
  const user = await staff();
  const game = await getGame(field(form, "slug"));
  if (!user || !game || game.review) return;
  const on = field(form, "on") === "1";
  await updateGame(game.slug, (g) => ({ ...g, hidden: on }));
  await logDecision({ by: user.handle, slug: game.slug, title: game.title, what: on ? "hid" : "showed" });
  refresh();
}

/** Features a game on the front page, or stops. The developer hears about it the first time. */
export async function setFeatured(form: FormData) {
  const user = await getUser();
  const game = await getGame(field(form, "slug"));
  if (!user?.admin || !game) return;
  const on = field(form, "on") === "1";
  await updateGame(game.slug, (g) => ({ ...g, featured: on }));
  if (on && !game.featured && !game.hidden) await notify(game.maker, { kind: "featured", slug: game.slug });
  await logDecision({ by: user.handle, slug: game.slug, title: game.title, what: on ? "featured" : "stopped featuring" });
  refresh();
}

/** Lets a held rating count. */
export async function approveReview(form: FormData) {
  const user = await staff();
  const slug = field(form, "slug"), handle = field(form, "handle");
  const game = await getGame(slug);
  if (!user || !game || handle === user.handle) return;
  await updateDoc<Held[]>("held", (all) => (all ?? []).map((h) => (h.slug === slug && h.handle === handle ? { ...h, ok: true } : h)));
  await refreshRating(slug);
  await notify(game.maker, { kind: "review", slug, by: handle });
  await logDecision({ by: user.handle, slug, title: game.title, what: `approved ${handle}'s rating of` });
  refresh();
}
