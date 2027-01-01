"use client";
import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/account-actions";
import { Field, Message, useForm } from "./form-kit";

function RecoveryCode({ code, next, lead, also }: { code: string; next: string; lead: string; also?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="stack">
      <h1>{lead}</h1>
      <p>Save this recovery code. It&apos;s the only way back in if you forget your password, and we can&apos;t show it again.</p>
      <p className="code-box">{code}</p>
      {also && <p>{also}</p>}
      <div className="row">
        <button className="btn btn-secondary" onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}>{copied ? "Copied" : "Copy code"}</button>
        <Link className="btn" href={next}>I&apos;ve saved it</Link>
      </div>
    </div>
  );
}
const Username = () => <input name="handle" required minLength={3} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} />;

export function SignUpForm({ next, mails }: { next: string; mails?: boolean }) {
  const { state, pending, onSubmit, error } = useForm(act.signUp);
  if (state.code) return <RecoveryCode code={state.code} next={next} lead="You're in" also={state.ok} />;
  return (
    <form className="stack" onSubmit={onSubmit}>
      <h1>Create an account</h1>
      <Field label="Username" hint="3 to 20 letters, numbers or underscores. Everyone can see it."><Username /></Field>
      <Field label="Password" hint="At least 8 characters."><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
      {mails && <Field label="Email (optional)" hint="Resets your password, and tells you about replies, new versions and news about your games. Turn any of it off in Settings."><input name="email" type="email" maxLength={200} autoComplete="email" /></Field>}
      <label className="check"><input type="checkbox" name="agree" required /> <span>I accept the <Link href="/rules" target="_blank">rules and privacy notes</Link>.</span></label>
      <Message error={error} />
      <button className="btn" disabled={pending}>{pending ? "Creating account" : "Create account"}</button>
      <p>Already have one? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
    </form>
  );
}
export function LogInForm({ next }: { next: string }) {
  const { pending, onSubmit, error } = useForm(act.logIn);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <h1>Sign in</h1>
      <input type="hidden" name="next" value={next} />
      <Field label="Username"><Username /></Field>
      <Field label="Password"><input name="password" type="password" required autoComplete="current-password" /></Field>
      <Message error={error} />
      <button className="btn" disabled={pending}>{pending ? "Signing in" : "Sign in"}</button>
      <p>New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link>. <Link href="/recover">Forgot your password?</Link></p>
    </form>
  );
}
export function RecoverForm() {
  const { state, pending, onSubmit, error } = useForm(act.recover);
  if (state.code) return <RecoveryCode code={state.code} next="/" lead="Password changed" />;
  return (
    <form className="stack" onSubmit={onSubmit}>
      <h1>Reset your password</h1>
      <p>Use the recovery code you got when you created your account.</p>
      <Field label="Username"><Username /></Field>
      <Field label="Recovery code"><input name="code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} /></Field>
      <Field label="New password" hint="At least 8 characters."><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
      <Message error={error} />
      <button className="btn" disabled={pending}>{pending ? "Changing password" : "Change password"}</button>
    </form>
  );
}
export function PasswordForm({ has }: { has: boolean }) {
  const { state, pending, onSubmit, error } = useForm(act.changePassword);
  return (
    <form className="stack" onSubmit={onSubmit}>
      {has && <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" /></Field>}
      <Field label="New password" hint="At least 8 characters."><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn" disabled={pending}>{has ? "Change password" : "Save password"}</button>
    </form>
  );
}
export function DeleteAccountForm({ has }: { has: boolean }) {
  const { pending, onSubmit, error } = useForm(act.deleteAccount);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <p>This removes your account, your games and your reviews. It can&apos;t be undone.</p>
      {has ? <Field label="Your password"><input name="current" type="password" required autoComplete="current-password" /></Field>
        : <Field label="Type your username to confirm"><input name="current" required autoComplete="off" autoCapitalize="none" /></Field>}
      <Message error={error} />
      <button className="btn btn-danger" disabled={pending}>Delete my account</button>
    </form>
  );
}
export function ClaimForm() {
  const { pending, onSubmit, error } = useForm(act.claimAdmin);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <h1>Admin</h1>
      <p>Enter the admin key to give this account admin rights. You only do this once.</p>
      <Field label="Admin key"><input name="key" type="password" required autoComplete="off" /></Field>
      <Message error={error} />
      <button className="btn" disabled={pending}>Make me an admin</button>
    </form>
  );
}
