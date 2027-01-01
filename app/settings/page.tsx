import type { Metadata } from "next";
import { Pages } from "@/components/pages";
import { AgentKeyForm } from "@/components/agent-key";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/forms";
import { ConnectedLogins, EmailForm, MailKindsForm } from "@/components/login-forms";
import { emailOn, MAIL_KINDS, wantsMail, type MailKind } from "@/lib/email";
import { problemText } from "@/lib/problems";
import { getsWeekly } from "@/lib/weekly";
import { loginSites } from "@/lib/social";
import { isStaff, requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ problem?: string; connected?: string }> }) {
  const user = await requireUser("/settings"), { name, bio, link, collab, dmsOff, agentKey, password, email, newEmail, logins } = user;
  const { problem, connected } = await searchParams, sites = loginSites();
  return (
    <div className="wrap page slim">
      <h1>Settings</h1>
      {problem && <p className="note note-bad">{problemText(problem)}</p>}
      {connected && <p className="note note-good">Connected. You can sign in with it from now on.</p>}
      <Pages label="Settings" start={problem || connected ? "logins" : undefined} pages={[
        { id: "profile", name: "Profile", body: <section><h2>Profile</h2><ProfileForm user={{ name, bio, link, collab: !!collab, dms: !dmsOff }} /></section> },
        ...(emailOn() ? [{ id: "email", name: "Email", body: <>
          <section><h2>Email address</h2><EmailForm email={email} waiting={newEmail} locked={!!password} /></section>
          {email && <section><h2>What we email you</h2><MailKindsForm kinds={(Object.keys(MAIL_KINDS) as MailKind[]).filter((k) => k !== "team" || isStaff(user)).map((k) => ({ k, group: MAIL_KINDS[k].group, label: MAIL_KINDS[k].label, on: wantsMail(user, k) }))} weekly={await getsWeekly(email)} /></section>}
        </> }] : []),
        { id: "logins", name: "Sign-in", body: <>
          {sites.length > 0 && <section><h2>Ways to sign in</h2><ConnectedLogins sites={sites.map((s) => ({ ...s, as: logins?.[s.p]?.name }))} /></section>}
          <section><h2>Password</h2>{!password && <p>You don&apos;t have a password yet. Add one if you want a second way in.</p>}<PasswordForm has={!!password} /></section>
          <section><details className="danger"><summary>Delete account</summary><DeleteAccountForm has={!!password} /></details></section>
        </> },
        { id: "agent", name: "AI agent", body: <section><h2>Key for your agent</h2><AgentKeyForm has={!!agentKey} /></section> },
      ]} />
    </div>
  );
}
