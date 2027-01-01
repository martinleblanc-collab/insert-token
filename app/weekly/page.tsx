import { Grid } from "@/components/bits";
import { SampleForm, WeeklyForm } from "@/components/weekly";
import { getUser } from "@/lib/auth";
import { emailOn } from "@/lib/email";
import { pageMeta } from "@/lib/seo";
import { getsWeekly, pickWeek } from "@/lib/weekly";

export const dynamic = "force-dynamic";
export const metadata = pageMeta({ title: "New games every Friday", description: "Get the best new games made with AI by email every Friday. Free to play in your browser, and easy to stop.", path: "/weekly" });
export default async function Weekly() {
  const [user, { fresh, updated }] = await Promise.all([getUser(), pickWeek()]), on = !!user?.email && (await getsWeekly(user.email));
  return (
    <div className="wrap page">
      <div className="weekly-top">
        <h1>New games every Friday</h1>
        <p className="lead">One email a week with the best new games made with AI. Free to play in your browser.</p>
        {!emailOn() ? <p className="note">The email isn&apos;t ready yet. Come back soon.</p> : on ? <p className="note note-good">You get this email at {user!.email}. You can stop it in Settings.</p> : <WeeklyForm email={user?.email ?? ""} />}
        {emailOn() && user?.admin && user.email && <SampleForm />}
      </div>
      {fresh.length > 0 && <section><h2>New this week</h2><Grid games={fresh} /></section>}
      {updated.length > 0 && <section><h2>New versions this week</h2><Grid games={updated} /></section>}
    </div>
  );
}
