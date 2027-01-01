import { redirect } from "next/navigation";
import { stopMail } from "@/app/login-actions";

/** The link in an email leads to a page with a button, because some mail programs open links by themselves. */
export const GET = (req: Request) => redirect(`/email/off?t=${encodeURIComponent(new URL(req.url).searchParams.get("t") ?? "")}`);
/** The unsubscribe button that Gmail and others show themselves. */
export async function POST(req: Request) {
  const form = new FormData();
  form.set("t", new URL(req.url).searchParams.get("t") ?? "");
  return new Response(null, { status: (await stopMail({}, form)).error ? 400 : 200 });
}
