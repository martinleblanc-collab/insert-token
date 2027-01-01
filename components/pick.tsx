"use client";
import { pickGame } from "@/app/staff-actions";
import { Field, Message, useForm } from "./form-kit";

/** For admins: a line about why they like a game. It shows with their name. */
export function PickGameForm({ slug, note }: { slug: string; note?: string }) {
  const { state, pending, onSubmit, error } = useForm(pickGame);
  return (
    <details className="inline-form"><summary>{note ? "Change your pick" : "Pick this game"}</summary>
      <form className="stack" onSubmit={(e) => onSubmit(e)}>
        <input type="hidden" name="slug" value={slug} />
        <Field label="Why do you like it?" hint="One sentence. It shows with your name, and the game is featured. Leave it empty to remove the pick."><textarea name="note" rows={3} maxLength={160} defaultValue={note} /></Field>
        <Message error={error} ok={state.ok} />
        <button className="btn btn-sm" disabled={pending}>{pending ? "Saving" : "Save pick"}</button>
      </form>
    </details>
  );
}
