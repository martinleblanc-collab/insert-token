"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Heart, Wrench } from "@phosphor-icons/react/dist/ssr";
import { rate, saveReview } from "@/app/actions";
import { CodeLogin } from "./code-login";
import { Field, Message, useForm } from "./form-kit";

/** Two buttons, saved with one tap. After that, a line about why, if they want. */
export function LoveForm({ slug, mine, member, mails }: { slug: string; mine?: { love: boolean; text: string }; member: boolean; /** Signing in with a code works, so it can happen right here. */ mails: boolean }) {
  const [love, setLove] = useState(mine?.love), [wish, setWish] = useState<boolean>(), [problem, setProblem] = useState(""), [pending, run] = useTransition();
  const { state, pending: sending, onSubmit, error } = useForm(saveReview);
  const router = useRouter(), path = usePathname();
  useEffect(() => setLove(mine?.love), [mine?.love]);
  const tap = (v: boolean) => {
    if (!member && mails) return setWish(v);
    if (!member) return router.push(`/login?next=${encodeURIComponent(path)}`);
    save(v);
  };
  const save = (v: boolean) => {
    const before = love;
    setLove(v); setProblem("");
    run(async () => { const no = await rate(slug, v); if (no) { setLove(before); setProblem(no); } });
  };
  return (
    <div className="love">
      <div className="love-row" role="group" aria-label="Rate this game">
        <button type="button" className="btn btn-secondary is-love" aria-pressed={(love ?? wish) === true} disabled={pending} onClick={() => tap(true)}><Heart weight="fill" aria-hidden />Love it</button>
        <button type="button" className="btn btn-secondary is-work" aria-pressed={(love ?? wish) === false} disabled={pending} onClick={() => tap(false)}><Wrench weight="fill" aria-hidden />Needs work</button>
      </div>
      <Message error={problem} />
      {/* Stays until the rating is saved, also when the page already knows they signed in. */}
      {love === undefined && wish !== undefined ? <div className="love-login"><p>Last step: sign in to save your rating.</p><CodeLogin label="Save my rating" done={() => { setWish(undefined); save(wish); router.refresh(); }} /></div>
        : love === undefined ? <p className="hint">{member ? "One tap is enough. You can say why after." : "One tap, then your email. It's free."}</p> : (
        <form className="stack" onSubmit={(e) => onSubmit(e)}>
          <input type="hidden" name="slug" value={slug} /><input type="hidden" name="love" value={love ? "yes" : "no"} />
          <Field label={love ? "What do you love? (optional)" : "What would make it better? (optional)"}><textarea name="text" rows={2} maxLength={1500} defaultValue={mine?.text} /></Field>
          <Message error={error} ok={state.ok} />
          <button className="btn btn-sm" disabled={sending || pending}>{sending ? "Posting" : mine?.text ? "Update review" : "Post review"}</button>
        </form>
      )}
    </div>
  );
}
