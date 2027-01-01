"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { askForCode, chooseName, enterCode } from "@/app/code-actions";
import { Field, Message, useForm } from "./form-kit";

/** Email, then a code, then a username for new people. `done` runs once they're signed in. */
export function CodeLogin({ done, label = "Continue" }: { done: () => void; label?: string }) {
  const [email, setEmail] = useState(""), [step, setStep] = useState<"email" | "code" | "name">("email"), [digits, setDigits] = useState("");
  const ask = useForm(askForCode), code = useForm(enterCode), name = useForm(chooseName), finished = useRef(false);
  const finish = () => { if (!finished.current) { finished.current = true; done(); } };
  useEffect(() => { if (ask.state.ok) { setDigits(""); setStep("code"); } }, [ask.state]);
  useEffect(() => { if (code.state.ok === "in") finish(); else if (code.state.ok === "name") setStep("name"); }, [code.state]);
  useEffect(() => { if (name.state.ok) finish(); }, [name.state]);
  if (step === "name") return (
    <form key="name" className="stack" onSubmit={(e) => name.onSubmit(e)}>
      <Field label="Choose a username" hint="3 to 20 letters, numbers or underscores. Everyone can see it."><input name="handle" required minLength={3} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus /></Field>
      <input type="hidden" name="agree" value="on" />
      <Message error={name.error} />
      <button className="btn" disabled={name.pending || !!name.state.ok}>{name.pending ? "Creating account" : "Create account"}</button>
      <p className="hint">By creating an account you accept the <Link href="/rules" target="_blank">rules and privacy notes</Link>. Do you already have one with a password? <Link href="/login">Sign in with it</Link> and add this email under Settings.</p>
    </form>
  );
  if (step === "code") return (
    <form key="code" className="stack" onSubmit={(e) => code.onSubmit(e)}>
      <input type="hidden" name="email" value={email} />
      <Field label="Your code" hint={`We sent six digits to ${email}. Check your spam folder too.`}><input className="code-input" name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus value={digits} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setDigits(v); if (v.length === 6 && v !== digits) { const form = e.target.form; setTimeout(() => form?.requestSubmit(), 0); } }} /></Field>
      <Message error={code.error} />
      <button className="btn" disabled={code.pending || code.state.ok === "in"}>{code.pending ? "Checking" : label}</button>
      <p><button type="button" className="link" onClick={() => setStep("email")}>Change the address or get a new code</button></p>
    </form>
  );
  return (
    <form key="email" className="stack" onSubmit={(e) => ask.onSubmit(e)}>
      <Field label="Email" hint="We send you a code. No password needed."><input name="email" type="email" required maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value.trim())} /></Field>
      <Message error={ask.error} />
      <button className="btn" disabled={ask.pending}>{ask.pending ? "Sending" : "Email me a code"}</button>
    </form>
  );
}
/** On a page of its own, it goes on to where the person was headed. */
export const CodeLoginPage = ({ next }: { next: string }) => <CodeLogin done={() => location.assign(next)} />;
