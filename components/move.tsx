"use client";
import { useActionState } from "react";
import { moveGame } from "@/app/member-actions";

/** Where the Play button leads: the copy stored here, or the developer's own site. */
export function MoveForm({ slug, away, copy }: { slug: string; away: boolean; copy: boolean }) {
  const [state, run, pending] = useActionState(moveGame, {});
  if (away && !copy) return null;
  return (
    <section>
      <h2>Where people play</h2>
      <form action={run} className="stack">
        <input type="hidden" name="slug" value={slug} />
        {away ? <><input type="hidden" name="back" value="1" /><p>The Play button opens your own site. We still have the copy you uploaded.</p></>
          : <><p>People play the copy stored here. If your game needs its own server, such as for accounts, shared leaderboards or multiplayer, let the Play button open your own site instead. Ratings, reviews and images stay.</p>
            <label className="field"><span className="field-label">Address of your game</span><input name="url" type="url" required placeholder="https://" /></label></>}
        {state.error && <p className="note note-bad" role="alert">{state.error}</p>}
        {state.ok && <p className="note note-good" role="status">{state.ok}</p>}
        <div className="row"><button className="btn btn-secondary" disabled={pending}>{away ? "Use the copy stored here" : "Open my own site"}</button></div>
      </form>
    </section>
  );
}
