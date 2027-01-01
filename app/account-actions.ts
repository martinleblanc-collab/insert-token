"use server";
import { redirect } from "next/navigation";
import { editUser, gamesBy, guard, member, refresh, type Action } from "@/lib/action-kit";
import { checkPassword, endSession, hashCode, hashPassword, limit, newRecoveryCode, same, startSession, type User } from "@/lib/auth";
import { updateGame } from "@/lib/games";
import { eraseMessages } from "@/lib/messages";
import { text } from "@/lib/publish";
import { dropSkills } from "@/lib/skills";
import { dropComments, dropReview } from "@/lib/staff";
import { statsKey } from "@/lib/stats";
import { deleteDoc, deleteFiles, getDoc, updateDoc, UserError } from "@/lib/store";
import { removeAllFiles } from "@/lib/upload";

const newPassword = (form: FormData) => {
  const p = String(form.get("password") ?? "");
  if (p.length < 8) throw new UserError("Use a password with at least 8 characters.");
  if (p.length > 200) throw new UserError("That password is too long.");
  return p;
};
const safeNext = (v: unknown) => {
  const s = String(v ?? "");
  return /^\/(?![/\\])/.test(s) ? s : "/";
};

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
    await deleteDoc(statsKey(g.slug));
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

export const claimAdmin: Action = async (_, form) => guard(async () => {
  const user = await member();
  await limit("admin", 5, 60);
  const key = process.env.ADMIN_KEY;
  if (!key || !same(String(form.get("key") ?? "").trim(), key)) throw new UserError("That key is wrong.");
  await editUser(user.handle, (u) => ({ ...u, admin: true }));
  refresh();
  redirect("/admin");
});
