"use server";
import { redirect } from "next/navigation";
import { guard, member, refresh, type Action, type FormState } from "@/lib/action-kit";
import { addFromPost, claim, draftFromPost, type Draft } from "@/lib/unclaimed";

type DraftState = FormState & { draft?: Draft };
export const readXPost: (prev: DraftState, form: FormData) => Promise<DraftState> = async (_, form) => {
  let draft: Draft | undefined;
  const state = await guard(async () => { draft = await draftFromPost(await member(), String(form.get("post") ?? "")); return {}; });
  return { ...state, draft };
};
export const addXGame: Action = async (_, form) => guard(async () => {
  const { slug } = await addFromPost(await member(), form);
  refresh();
  redirect(`/games/${slug}`);
});
export const claimAccount: Action = async (_, form) => guard(async () => {
  const user = await member();
  await claim(user, String(form.get("x") ?? ""), { key: String(form.get("key") ?? "") || undefined, post: String(form.get("post") ?? "") });
  refresh();
  redirect(`/u/${user.handle}`);
});
