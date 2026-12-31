"use client";
import { useActionState } from "react";
import { Check, PencilSimple, X } from "@phosphor-icons/react/dist/ssr";
import { reviewGame } from "@/app/staff-actions";

/** Approve, send back or turn down a new game. */
export function DecideForm({ slug }: { slug: string }) {
  const [state, run, pending] = useActionState(reviewGame, {});
  return (
    <form action={run} className="decide">
      <input type="hidden" name="slug" value={slug} />
      <label className="field"><span className="field-label">Message to the developer</span><span className="hint muted">Needed when you ask for changes or turn the game down.</span><textarea name="note" rows={2} maxLength={1000} /></label>
      {state.error && <p className="note note-bad" role="alert">{state.error}</p>}
      <div className="row">
        <button className="btn btn-sm" name="to" value="approve" disabled={pending}><Check weight="bold" aria-hidden />Approve</button>
        <button className="btn btn-secondary btn-sm" name="to" value="changes" disabled={pending}><PencilSimple weight="fill" aria-hidden />Ask for changes</button>
        <button className="btn btn-secondary btn-sm" name="to" value="reject" disabled={pending}><X weight="bold" aria-hidden />Turn down</button>
      </div>
    </form>
  );
}
