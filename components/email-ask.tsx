"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "@phosphor-icons/react";
import { saveEmail } from "@/app/login-actions";
import { Field, Message, useForm } from "./form-kit";

/** Pages for looking around. It stays away from forms, games and signing in. */
const CALM = /^\/($|games(\/[^/]+)?$|genres|picks|saved|stats$|notifications|makers|u\/)/;

/** Asks a member without an email address for one. It doesn't block the page, and "Not now" keeps it away for 90 days. */
export function EmailAsk({ ask, locked }: { ask: boolean; locked: boolean }) {
  // Kept from the first time, so the answer still shows after saving has refreshed the page.
  const [open, setOpen] = useState(ask), [writing, setWriting] = useState(false), calm = CALM.test(usePathname());
  const { state, pending, onSubmit, error } = useForm(saveEmail);
  if (!open || !calm) return null;
  const close = () => { if (!state.ok) document.cookie = `noemail=1; path=/; max-age=${90 * 86400}; samesite=lax`; setOpen(false); };
  return (
    <aside className="email-ask" aria-labelledby="email-ask">
      <div className="email-ask-top"><strong id="email-ask">{state.ok ? "Check your inbox" : "Add your email"}</strong><button type="button" className="icon-btn" aria-label="Close" onClick={close}><X weight="bold" aria-hidden /></button></div>
      {state.ok ? <p>{state.ok}</p> : !writing ? <>
        <p>Get replies and game updates, and a way back in if you forget your password.</p>
        <div className="row"><button type="button" className="btn btn-sm" onClick={() => setWriting(true)}>Add email</button><button type="button" className="btn btn-secondary btn-sm" onClick={close}>Not now</button></div>
      </> : (
        <form className="stack" onSubmit={(e) => onSubmit(e)}>
          <Field label="Email address"><input name="email" type="email" required autoFocus maxLength={200} autoComplete="email" /></Field>
          {locked && <Field label="Your password"><input name="current" type="password" required autoComplete="current-password" /></Field>}
          <label className="check"><input type="checkbox" name="weekly" /> <span>Also send me the best new games every Friday</span></label>
          <Message error={error} />
          <div className="row"><button className="btn btn-sm" disabled={pending}>{pending ? "Saving" : "Save email"}</button><button type="button" className="btn btn-secondary btn-sm" onClick={close}>Not now</button></div>
        </form>
      )}
    </aside>
  );
}
