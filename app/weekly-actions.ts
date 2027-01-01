"use server";
import { revalidatePath } from "next/cache";
import { admin, guard, type Action } from "@/lib/action-kit";
import { getUser, limit } from "@/lib/auth";
import { emailOn } from "@/lib/email";
import { cleanEmail } from "@/lib/members";
import { unseal } from "@/lib/sealed";
import { UserError } from "@/lib/store";
import { askToJoin, getsWeekly, joinWeekly, sendSample } from "@/lib/weekly";

/** Says the same whether or not someone is already on the list, so nobody can use it to find out. */
export const joinWeeklyList: Action = async (_, form) => guard(async () => {
  if (!emailOn()) throw new UserError("Emails aren't available yet.");
  const email = cleanEmail(String(form.get("email") ?? "")), user = await getUser();
  if (user?.email?.toLowerCase() === email.toLowerCase()) {
    await joinWeekly(email);
    revalidatePath("/weekly");
    return { ok: "You're on the list. The next one comes on Friday." };
  }
  await limit("weekly", 5, 60);
  await limit("weekly-to", 2, 60, email.toLowerCase());
  // These use the same daily emails as password resets, so there's a limit for everyone together too.
  await limit("weekly-all", 20, 60, "all");
  if (!(await getsWeekly(email))) askToJoin(email);
  return { ok: "Check your inbox. If you're not on the list yet, there's a link to confirm your address." };
});
export const confirmWeekly: Action = async (_, form) => guard(async () => {
  const t = unseal<{ e: string }>("weekly-join", form.get("t"));
  if (!t) throw new UserError("This link is too old. Sign up again to get a new one.");
  await joinWeekly(t.e);
  return { ok: "You're on the list. The next one comes on Friday." };
});
export const sendMeSample: Action = async () => guard(async () => {
  const user = await admin();
  if (!user.email) throw new UserError("Add and confirm your email address in Settings first.");
  await limit("sample", 5, 60, user.handle);
  const result = await sendSample(user.email);
  if (result !== "sent") throw new UserError(result === "nothing" ? "Nothing is new this week, so there's no email." : result === "full" ? "Today's emails are used up. Try again tomorrow." : "Resend didn't accept it. Try again in a minute.");
  return { ok: `Sent to ${user.email}.` };
});
