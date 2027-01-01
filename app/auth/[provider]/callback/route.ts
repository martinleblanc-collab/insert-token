import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser, same, startSession, type User } from "@/lib/auth";
import { addLogin, byLogin } from "@/lib/members";
import { seal, unseal } from "@/lib/sealed";
import { identify, isOn, type Identity } from "@/lib/social";
import { getDoc, UserError } from "@/lib/store";
import { claimByLogin } from "@/lib/unclaimed";

type Trip = { p: string; state: string; verifier: string; next: string; link?: string };

/** Where the other site sends people back to. */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params, q = new URL(req.url).searchParams, jar = await cookies();
  const trip = unseal<Trip>("trip", jar.get("login_trip")?.value);
  jar.delete({ name: "login_trip", path: "/auth" });
  const home = trip?.link ? "/settings" : "/login", fail = (problem: string) => `${home}?problem=${problem}`;
  // The state ties the answer to the browser that asked, so nobody can sign someone else in to their own account.
  if (!trip || trip.p !== provider || !isOn(provider) || !same(q.get("state") ?? "", trip.state)) redirect(fail("expired"));
  if (q.get("error") || !q.get("code")) redirect(fail("stopped"));
  let who: Identity | null = null;
  try { who = await identify(provider, q.get("code")!, trip.verifier); } catch (e) { console.error("social login", e); }
  if (!who) redirect(fail("failed"));

  if (trip.link) {
    const user = await getUser();
    if (user?.handle !== trip.link) redirect("/login?problem=expired");
    let problem = "";
    try { await addLogin(user.handle, provider, { id: who.id, name: who.username || who.name }); await claimByLogin(user, who); }
    catch (e) { if (!(e instanceof UserError)) throw e; problem = "taken"; }
    redirect(problem ? fail(problem) : "/settings?connected=1#logins");
  }
  const handle = await byLogin(provider, who.id), user = handle ? await getDoc<User>(`users/${handle}`) : null;
  if (user?.banned) redirect("/login?problem=closed");
  if (user) {
    await startSession(user);
    await claimByLogin(user, who);
    redirect(trip.next);
  }
  // Someone new chooses a username first.
  jar.set("newcomer", seal("newcomer", who, 30), { httpOnly: true, secure: !!process.env.VERCEL, sameSite: "lax", path: "/", maxAge: 1800 });
  redirect(`/welcome?next=${encodeURIComponent(trip.next)}`);
}
