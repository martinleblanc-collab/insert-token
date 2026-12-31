// Shared by the server actions: who is asking, and how errors come back to a form.
import "server-only";
import { revalidatePath } from "next/cache";
import { getUser, type User } from "./auth";
import { allGames } from "./games";
import { updateDoc, UserError } from "./store";

export type FormState = { error?: string; ok?: string; code?: string };
export type Action = (prev: FormState, form: FormData) => Promise<FormState>;

export const guard = async (fn: () => Promise<FormState>): Promise<FormState> => {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
};
export async function member() {
  const user = await getUser();
  if (!user) throw new UserError("You've been signed out. Sign in and try again.");
  return user;
}
export async function admin() {
  const user = await member();
  if (!user.admin) throw new UserError("Only admins can do that.");
  return user;
}
export const editUser = (handle: string, fn: (u: User) => User) =>
  updateDoc<User>(`users/${handle}`, (u) => {
    if (!u) throw new UserError("That account doesn't exist.");
    return fn(u);
  });
export const gamesBy = async (handle: string) => (await allGames()).filter((g) => g.maker === handle);
export const refresh = () => revalidatePath("/", "layout");
/** For buttons without a place to show an error: someone else was faster, or the thing is already gone. */
export const ignore = (e: unknown) => { if (!(e instanceof UserError)) throw e; };
