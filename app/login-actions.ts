"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { editUser, guard, member, refresh, type Action } from "@/lib/action-kit";
import { checkPassword, hashPassword, isStaff, limit, startSession, type User } from "@/lib/auth";
import { askToConfirm, emailOn, mail, MAIL_KINDS, sendReset, warnPassword, type MailKind } from "@/lib/email";
import { addLogin, byEmail, byLogin, cleanEmail, createMember, dropEmail, dropLogin, setEmail } from "@/lib/members";
import { unseal } from "@/lib/sealed";
import type { Identity } from "@/lib/social";
import { getDoc, UserError } from "@/lib/store";
import { getsWeekly, joinWeekly, leaveById, leaveWeekly } from "@/lib/weekly";
import { claimByLogin } from "@/lib/unclaimed";

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const OLD = "This link is too old or was already used. Ask for a new one.";

/** The last step for someone who signed in with another site for the first time. */
export const finishSignUp: Action = async (_, form) => guard(async () => {
  const jar = await cookies(), who = unseal<Identity>("newcomer", jar.get("newcomer")?.value);
  if (!who || (await byLogin(who.p, who.id))) throw new UserError("That took too long. Go back and sign in again.");
  const email = emailOn() && field(form, "email") ? cleanEmail(field(form, "email")) : "";
  const user = await createMember(form, { name: who.name || undefined, ...(who.p === "x" && who.username ? { link: `https://x.com/${who.username}` } : {}) } as Partial<User>);
  await addLogin(user.handle, who.p, { id: who.id, name: who.username || who.name });
  if (email && email.toLowerCase() === who.email?.toLowerCase()) await setEmail(user.handle, email).catch((e) => { if (!(e instanceof UserError)) throw e; });
  else if (email) { await editUser(user.handle, (u) => ({ ...u, newEmail: email })); askToConfirm(user.handle, email); }
  jar.delete("newcomer");
  await startSession(user);
  await claimByLogin(user, who);
  refresh();
  const next = field(form, "next");
  redirect(/^\/(?![/\\])/.test(next) ? next : "/");
});
export const disconnect: Action = async (_, form) => guard(async () => {
  await dropLogin(await member(), field(form, "provider"));
  refresh();
  return { ok: "Disconnected." };
});

/* ---------- Email ---------- */

export const saveEmail: Action = async (_, form) => guard(async () => {
  const user = await member();
  if (!emailOn()) throw new UserError("Emails aren't available yet.");
  await limit("email", 6, 60, user.handle);
  // Whoever controls the address can choose a new password, so changing it takes the current one.
  if (user.password && !(await checkPassword(String(form.get("current") ?? ""), user.password))) throw new UserError("Your password is wrong.");
  const given = field(form, "email");
  if (!given) {
    await dropEmail(user);
    await editUser(user.handle, ({ email: _e, newEmail: _n, ...u }) => u);
    refresh();
    return { ok: "Your email address is removed." };
  }
  const email = cleanEmail(given);
  if (email === user.email) return { ok: "That's already your address." };
  await editUser(user.handle, (u) => ({ ...u, newEmail: email }));
  askToConfirm(user.handle, email, form.get("weekly") === "on");
  refresh();
  return { ok: `We sent a link to ${email}. Open it to finish.` };
});
export const saveMailKinds: Action = async (_, form) => guard(async () => {
  const user = await member();
  await editUser(user.handle, (u) => ({ ...u, mailOff: (Object.keys(MAIL_KINDS) as MailKind[]).filter((k) => form.get(k) !== "on" && (k !== "team" || isStaff(user))) }));
  if (user.email) await (form.get("weekly") === "on" ? joinWeekly : leaveWeekly)(user.email);
  refresh();
  return { ok: "Saved" };
});
export const confirmEmail: Action = async (_, form) => guard(async () => {
  const t = unseal<{ h: string; e: string; w?: boolean }>("mail-confirm", form.get("t")), user = t && (await getDoc<User>(`users/${t.h}`));
  if (!t || !user || user.banned || user.newEmail !== t.e) throw new UserError(user && user.email === t?.e ? "This address is already confirmed." : OLD);
  const before = user.email, weekly = !!before && (await getsWeekly(before));
  await setEmail(user.handle, t.e);
  if (weekly) await leaveWeekly(before);
  if (weekly || t.w) await joinWeekly(t.e);
  if (before) mail({ to: before, subject: "Your email address was changed", lines: [`Your account, ${user.handle}, now uses another email address. If that wasn't you, sign in and change your password.`], button: ["Open settings", "/settings"], foot: "We always send this to the old address when an email address changes." });
  return { ok: "Your email address is confirmed." };
});
export const stopMail: Action = async (_, form) => guard(async () => {
  const list = unseal<{ i: string }>("weekly-off", form.get("t"));
  if (list) { await leaveById(list.i); return { ok: "Done. You won't get the weekly email any more." }; }
  const t = unseal<{ h: string; k: MailKind }>("mail-off", form.get("t"));
  if (!t) throw new UserError("This link is too old. Sign in and change it under Settings.");
  if (await getDoc(`users/${t.h}`)) await editUser(t.h, (u) => ({ ...u, mailOff: [...new Set([...(u.mailOff ?? []), t.k])] }));
  return { ok: "Done. You won't get these emails any more." };
});

/** Says the same whether or not the account exists, so nobody can use it to find out. */
export const askForReset: Action = async (_, form) => guard(async () => {
  const who = field(form, "who").toLowerCase();
  if (!who || !emailOn()) throw new UserError("Type your username or email address.");
  await limit("forgot", 10, 60);
  await limit("forgot-name", 3, 60, who.slice(0, 200));
  const user = who.includes("@") ? await byEmail(who) : /^[a-z0-9_]{3,20}$/.test(who) ? await getDoc<User>(`users/${who}`) : null;
  if (user?.email && !user.banned) sendReset(user);
  return { ok: "If that account has a confirmed email address, a link is on its way. Check your spam folder too." };
});
export const resetPassword: Action = async (_, form) => guard(async () => {
  const t = unseal<{ h: string; s: number }>("mail-reset", form.get("t")), password = String(form.get("password") ?? "");
  if (!t) throw new UserError(OLD);
  if (password.length < 8 || password.length > 200) throw new UserError("Use a password with 8 to 200 characters.");
  const hashed = await hashPassword(password);
  // The session number goes up with every new password, so the link works once.
  await startSession(await editUser(t.h, (u) => { if (u.session !== t.s || u.banned) throw new UserError(OLD); return { ...u, password: hashed, session: u.session + 1 }; }));
  const user = await getDoc<User>(`users/${t.h}`);
  if (user) warnPassword(user);
  refresh();
  redirect("/");
});
