"use client";
import * as act from "@/app/weekly-actions";
import { Field, Message, useForm } from "./form-kit";

export function WeeklyForm({ email }: { email: string }) {
  const { state, pending, onSubmit, error } = useForm(act.joinWeeklyList);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <Field label="Email address" hint="We only use it for this email. Every one has a link to stop."><input name="email" type="email" required maxLength={200} defaultValue={email} autoComplete="email" /></Field>
      <Message error={error} ok={state.ok} />
      {!state.ok && <button className="btn" disabled={pending}>Send me new games</button>}
    </form>
  );
}
/** For admins: this week's email, to their own address only. */
export function SampleForm() {
  const { state, pending, onSubmit, error } = useForm(act.sendMeSample);
  return <form className="stack" onSubmit={(e) => onSubmit(e)}><Message error={error} ok={state.ok} /><button className="btn btn-secondary" disabled={pending}>{pending ? "Sending" : "Send me a test"}</button></form>;
}
