"use server";
import { cookies } from "next/headers";
import { guard, refresh, type Action } from "@/lib/action-kit";
import { limit, startSession } from "@/lib/auth";
import { checkCode, sendCode } from "@/lib/codes";
import { emailOn } from "@/lib/email";
import { byEmail, cleanEmail, createMember, setEmail } from "@/lib/members";
import { seal, unseal } from "@/lib/sealed";
import { UserError } from "@/lib/store";

const COOKIE = "new_email";

/** Everyone gets a code, with or without an account, so nobody can use this to find out who has one. */
export const askForCode: Action = async (_, form) => guard(async () => {
  if (!emailOn()) throw new UserError("Emails aren't available yet. Use a password.");
  const email = cleanEmail(String(form.get("email") ?? ""));
  await limit("code", 8, 60);
  await limit("code-to", 5, 60, email.toLowerCase());
  await limit("code-all", 60, 60, "all");
  if (!(await sendCode(email))) throw new UserError("We couldn't send the email. Try again in a minute, or use a password.");
  return { ok: "sent" };
});
/** "in" when they're signed in, "name" when they're new and choose a username first. */
export const enterCode: Action = async (_, form) => guard(async () => {
  const email = cleanEmail(String(form.get("email") ?? "")), code = String(form.get("code") ?? "").replace(/\D/g, "");
  await limit("code-try", 30, 15);
  if (code.length !== 6 || !(await checkCode(email, code))) throw new UserError("That code is wrong or too old. Check the newest email, or get a new code.");
  const user = await byEmail(email);
  if (user?.banned) throw new UserError("This account has been closed for breaking the rules.");
  if (user) { await startSession(user); refresh(); return { ok: "in" }; }
  (await cookies()).set(COOKIE, seal("new-email", { e: email }, 30), { httpOnly: true, secure: !!process.env.VERCEL, sameSite: "lax", path: "/", maxAge: 1800 });
  return { ok: "name" };
});
export const chooseName: Action = async (_, form) => guard(async () => {
  const jar = await cookies(), t = unseal<{ e: string }>("new-email", jar.get(COOKIE)?.value);
  if (!t || (await byEmail(t.e))) throw new UserError("That took too long. Start again with your email.");
  const user = await createMember(form, {});
  await setEmail(user.handle, t.e);
  jar.delete(COOKIE);
  await startSession(user);
  refresh();
  return { ok: "in" };
});
