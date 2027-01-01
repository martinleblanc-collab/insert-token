import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { seal } from "@/lib/sealed";
import { isOn, random, startUrl } from "@/lib/social";

/** Sends someone to another site to sign in. With ?link=1, a member connects that account to their own. */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params, q = new URL(req.url).searchParams, next = q.get("next") ?? "/";
  if (!isOn(provider)) redirect("/login?problem=off");
  const user = q.has("link") ? await getUser() : null;
  if (q.has("link") && !user) redirect("/login?next=/settings");
  const state = random(), verifier = random();
  (await cookies()).set("login_trip", seal("trip", { p: provider, state, verifier, next: /^\/(?![/\\])/.test(next) ? next.slice(0, 500) : "/", ...(user ? { link: user.handle } : {}) }, 10), { httpOnly: true, secure: !!process.env.VERCEL, sameSite: "lax", path: "/auth", maxAge: 600 });
  redirect(startUrl(provider, state, verifier));
}
