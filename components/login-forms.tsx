"use client";
import Link from "next/link";
import { DiscordLogo, GithubLogo, GoogleLogo, XLogo } from "@phosphor-icons/react/dist/ssr";
import * as act from "@/app/login-actions";
import { confirmWeekly } from "@/app/weekly-actions";
import type { Action } from "@/lib/action-kit";
import { Field, Message, useForm } from "./form-kit";

const ICONS: Record<string, typeof XLogo> = { x: XLogo, google: GoogleLogo, github: GithubLogo, discord: DiscordLogo };
type Sites = { p: string; name: string }[];

/** "Continue with X" and the others, below the form with a username and password. */
export function SocialLogins({ sites, next }: { sites: Sites; next: string }) {
  if (!sites.length) return null;
  return (
    <div className="logins">
      <p className="logins-or">or</p>
      {sites.map(({ p, name }) => { const Icon = ICONS[p]; return <a key={p} className="btn btn-secondary" href={`/auth/${p}?next=${encodeURIComponent(next)}`}><Icon weight="bold" aria-hidden />Continue with {name}</a>; })}
    </div>
  );
}
function Disconnect({ p, name }: { p: string; name: string }) {
  const { pending, onSubmit, error } = useForm(act.disconnect);
  return <form onSubmit={(e) => onSubmit(e)}><input type="hidden" name="provider" value={p} /><button className="link" disabled={pending} aria-label={`Disconnect ${name}`}>Disconnect</button><Message error={error} /></form>;
}
export function ConnectedLogins({ sites }: { sites: { p: string; name: string; as?: string }[] }) {
  return <ul className="login-list">{sites.map(({ p, name, as }) => { const Icon = ICONS[p]; return <li key={p}><Icon weight="bold" aria-hidden /><span>{name}{as && <span className="muted"> {as}</span>}</span>{as !== undefined ? <Disconnect p={p} name={name} /> : <a className="btn btn-secondary btn-sm" href={`/auth/${p}?link=1`}>Connect</a>}</li>; })}</ul>;
}

export function WelcomeForm({ site, handle, email, next, mails }: { site: string; handle: string; email: string; next: string; mails: boolean }) {
  const { pending, onSubmit, error } = useForm(act.finishSignUp);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <h1>Choose a username</h1>
      <p>You&apos;re signed in with {site}. Pick a name for Insert Token, and you&apos;re done.</p>
      <input type="hidden" name="next" value={next} />
      <Field label="Username" hint="3 to 20 letters, numbers or underscores. Everyone can see it."><input name="handle" required minLength={3} maxLength={20} defaultValue={handle} autoComplete="username" autoCapitalize="none" spellCheck={false} /></Field>
      {mails && <Field label="Email (optional)" hint="Resets your password, and tells you about replies, new versions and news about your games. Turn any of it off in Settings."><input name="email" type="email" maxLength={200} defaultValue={email} autoComplete="email" /></Field>}
      <label className="check"><input type="checkbox" name="agree" required /> <span>I accept the <Link href="/rules" target="_blank">rules and privacy notes</Link>.</span></label>
      <Message error={error} />
      <button className="btn" disabled={pending}>{pending ? "Creating account" : "Create account"}</button>
      <p>Already have an account here? <Link href="/login?next=/settings">Sign in with your password</Link>, then connect {site} under Settings.</p>
    </form>
  );
}

export function EmailForm({ email, waiting, locked }: { email?: string; waiting?: string; locked: boolean }) {
  const { state, pending, onSubmit, error } = useForm(act.saveEmail);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <Field label="Email address" hint="Lets you reset your password and get alerts. Only you can see it. Leave it empty to remove it."><input name="email" type="email" maxLength={200} defaultValue={waiting ?? email} autoComplete="email" /></Field>
      {locked && <Field label="Your password"><input name="current" type="password" required autoComplete="current-password" /></Field>}
      {!state.ok && waiting && <p className="note">Open the link we sent to {waiting} to confirm it. Save again to get a new one.</p>}
      <Message error={error} ok={state.ok} />
      <button className="btn" disabled={pending}>Save email</button>
    </form>
  );
}
export function MailKindsForm({ kinds, weekly }: { kinds: { k: string; group: string; label: string; on: boolean }[]; weekly: boolean }) {
  const { state, pending, onSubmit, error } = useForm(act.saveMailKinds);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <p>Email me when something happens. You get one email, and no more like it until you&apos;ve looked at your notifications.</p>
      {[...Map.groupBy(kinds, (x) => x.group)].map(([group, list]) => <fieldset key={group} className="mail-kinds"><legend className="field-label">{group}</legend>{list.map(({ k, label, on }) => <label key={k} className="check"><input type="checkbox" name={k} defaultChecked={on} /> <span>{label}</span></label>)}</fieldset>)}
      <fieldset className="mail-kinds"><legend className="field-label">Every Friday</legend><label className="check"><input type="checkbox" name="weekly" defaultChecked={weekly} /> <span>Send me the best new games of the week</span></label></fieldset>
      <Message error={error} ok={state.ok} />
      <button className="btn btn-secondary" disabled={pending}>Save choices</button>
    </form>
  );
}
export function ForgotForm() {
  const { state, pending, onSubmit, error } = useForm(act.askForReset);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <h1>Reset your password</h1>
      <p>We&apos;ll send a link to the email address on your account.</p>
      <Field label="Username or email"><input name="who" required maxLength={200} autoComplete="username" autoCapitalize="none" spellCheck={false} /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn" disabled={pending}>Send me a link</button>
    </form>
  );
}
export function NewPasswordForm({ token }: { token: string }) {
  const { pending, onSubmit, error } = useForm(act.resetPassword);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <h1>Choose a new password</h1>
      <input type="hidden" name="t" value={token} />
      <Field label="New password" hint="At least 8 characters. Your other devices are signed out."><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
      <Message error={error} />
      <button className="btn" disabled={pending}>Save and sign in</button>
    </form>
  );
}
const PRESS: Record<"confirm" | "stop" | "weekly", { act: Action; title: string; label: string }> = {
  confirm: { act: act.confirmEmail, title: "Confirm your email", label: "Confirm my email" },
  stop: { act: act.stopMail, title: "Turn these emails off", label: "Turn them off" },
  weekly: { act: confirmWeekly, title: "New games every Friday", label: "Send me the games" },
};
/** One button for links in emails, because some mail programs open links by themselves. */
export function PressForm({ what, token }: { what: keyof typeof PRESS; token: string }) {
  const { act: action, title, label } = PRESS[what];
  const { state, pending, onSubmit, error } = useForm(action);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <h1>{title}</h1>
      <input type="hidden" name="t" value={token} />
      <Message error={error} ok={state.ok} />
      {state.ok ? <p><Link href={what === "weekly" ? "/games?sort=new" : "/settings"}>{what === "weekly" ? "Play something now" : "Open settings"}</Link></p> : <button className="btn" disabled={pending}>{label}</button>}
    </form>
  );
}
