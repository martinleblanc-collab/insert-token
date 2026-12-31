"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { Copy } from "@phosphor-icons/react/dist/ssr";
import * as act from "@/app/actions";
import * as staff from "@/app/staff-actions";
import { cropImage, Field, Message, useForm } from "./form-kit";

export { Field } from "./form-kit";
export { ClaimForm, DeleteAccountForm, LogInForm, PasswordForm, RecoverForm, SignUpForm } from "./account-forms";

export function ProfileForm({ user }: { user: { name: string; bio: string; link: string; collab: boolean; dms: boolean } }) {
  const { state, pending, onSubmit, error } = useForm(act.saveProfile);
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e, (f) => cropImage(f, "avatar", 256, 256))}>
      <Field label="Picture (optional)" hint="We crop it to a square."><input type="file" name="avatar" accept="image/png,image/jpeg,image/webp" /></Field>
      <Field label="Display name"><input name="name" defaultValue={user.name} required maxLength={40} /></Field>
      <Field label="About you"><textarea name="bio" defaultValue={user.bio} rows={3} maxLength={300} /></Field>
      <Field label="Your link" hint="Your website or a social profile."><input name="link" defaultValue={user.link} maxLength={200} inputMode="url" /></Field>
      <label className="check"><input type="checkbox" name="collab" defaultChecked={user.collab} /> <span>Show that I&apos;m open to building together</span></label>
      <label className="check"><input type="checkbox" name="dms" defaultChecked={user.dms} /> <span>Members can send me private messages</span></label>
      <Message error={error} ok={state.ok} />
      <button className="btn" disabled={pending}>Save profile</button>
    </form>
  );
}
/* ---------- Games. The form for a game itself is in game-form.tsx ---------- */

export function DeleteGameForm({ slug, title }: { slug: string; title: string }) {
  const { pending, onSubmit, error } = useForm(act.deleteGame);
  return (
    <details className="danger">
      <summary>Delete this game</summary>
      <form className="stack" onSubmit={onSubmit}>
        <input type="hidden" name="slug" value={slug} />
        <p>{title}, its files and its reviews will be gone for good.</p>
        <Message error={error} />
        <button className="btn btn-danger" disabled={pending}>Delete {title}</button>
      </form>
    </details>
  );
}
export function CopyPrompt({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button className="btn btn-secondary" onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); })}><Copy weight="fill" aria-hidden />{done ? "Copied" : "Copy prompt"}</button>;
}

/* ---------- Reviews ---------- */

const WORDS = ["", "Not for me", "Needs work", "Good", "Great", "Excellent"];
export function ReviewForm({ slug, mine }: { slug: string; mine?: { rating: number; text: string } }) {
  const { state, pending, onSubmit, error } = useForm(act.saveReview);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  return (
    <form className="stack panel" onSubmit={onSubmit}>
      <input type="hidden" name="slug" value={slug} />
      <fieldset className="rate">
        <legend>{mine ? "Change your rating" : "Rate this game"}</legend>
        <div className="rate-row">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? "on" : ""}>
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} required />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1.8 3.1 6.7 7.3.9-5.4 5 1.4 7.2L12 18l-6.4 3.6L7 14.4l-5.4-5 7.3-.9z" /></svg>
              <span className="sr">{n} of 5, {WORDS[n]}</span>
            </label>
          ))}
          <span className="rate-word">{WORDS[rating]}</span>
        </div>
      </fieldset>
      <Field label="Review (optional)" hint="What worked, and what would you change?"><textarea name="text" rows={3} maxLength={1500} defaultValue={mine?.text} /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn" disabled={pending}>{pending ? "Posting" : mine ? "Update review" : "Post review"}</button>
    </form>
  );
}
export function ReplyForm({ slug, handle, has }: { slug: string; handle: string; has: boolean }) {
  const { pending, onSubmit, error } = useForm(act.replyToReview);
  const box = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={box} className="inline-form">
      <summary>{has ? "Change reply" : "Reply"}</summary>
      <form className="stack" onSubmit={(e) => { onSubmit(e); if (box.current) box.current.open = false; }}>
        <input type="hidden" name="slug" value={slug} /><input type="hidden" name="handle" value={handle} />
        <Field label="Your reply"><textarea name="text" rows={2} required maxLength={800} /></Field>
        <Message error={error} />
        <button className="btn" disabled={pending}>Post reply</button>
      </form>
    </details>
  );
}
export function CommentForm({ slug, parent, developer }: { slug: string; parent?: string; developer?: boolean }) {
  const { state, pending, onSubmit, error } = useForm(act.postComment);
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (state.ok) { form.current?.reset(); if (box.current) box.current.open = false; } }, [state]);
  const body = (
    <form ref={form} className="stack" onSubmit={onSubmit}>
      <input type="hidden" name="slug" value={slug} />{parent && <input type="hidden" name="parent" value={parent} />}
      <Field label={parent ? "Your reply" : "Add a comment"} hint={developer ? "It will be marked as coming from the developer." : undefined}>
        <textarea name="text" rows={parent ? 2 : 3} required maxLength={1500} placeholder={parent || developer ? undefined : "Ask the developer something, or share a tip"} />
      </Field>
      <Message error={error} />
      <button className="btn btn-secondary" disabled={pending}>{pending ? "Posting" : parent ? "Post reply" : "Post comment"}</button>
    </form>
  );
  return parent ? <details ref={box} className="inline-form"><summary>Reply</summary>{body}</details> : body;
}
export function ReportForm({ slug, review, comment }: { slug: string; review?: string; comment?: string }) {
  const { state, pending, onSubmit, error } = useForm(act.report);
  return (
    <details className="inline-form">
      <summary>{review || comment ? "Report" : "Report this game"}</summary>
      {state.ok ? <Message ok={state.ok} /> : (
        <form className="stack" onSubmit={onSubmit}>
          <input type="hidden" name="slug" value={slug} />{review && <input type="hidden" name="review" value={review} />}{comment && <input type="hidden" name="comment" value={comment} />}
          <Field label="What's wrong with it?"><textarea name="reason" rows={2} required maxLength={600} /></Field>
          <Message error={error} />
          <button className="btn" disabled={pending}>Send report</button>
        </form>
      )}
    </details>
  );
}

/* ---------- Skills ---------- */

export function SkillForm() {
  const { state, pending, onSubmit, error } = useForm(act.submitSkill);
  if (state.ok) return <p className="note note-good">{state.ok}</p>;
  return (
    <form className="stack" onSubmit={onSubmit}>
      <Field label="Name"><input name="title" required maxLength={50} placeholder="Better boss fights" /></Field>
      <Field label="What it's for" hint="One sentence that says when to use it."><input name="summary" required maxLength={160} /></Field>
      <Field label="Instructions" hint="What the AI should do, step by step. Plain text or Markdown."><textarea name="body" className="mono" rows={14} required maxLength={20000} /></Field>
      <label className="check"><input type="checkbox" name="rights" required /> <span>I wrote this or have the right to share it, and others may use it freely.</span></label>
      <Message error={error} />
      <button className="btn" disabled={pending}>{pending ? "Sending" : "Send for review"}</button>
    </form>
  );
}
export function CopySkill({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button className="btn btn-secondary" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true))}><Copy weight="fill" aria-hidden />{done ? "Copied" : "Copy skill"}</button>;
}

/* ---------- Private messages ---------- */

export function MessageForm({ to, name }: { to: string; name: string }) {
  const { state, pending, onSubmit, error } = useForm(act.postMessage);
  const [text, setText] = useState("");
  useEffect(() => { if (state.ok) setText(""); }, [state]);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <input type="hidden" name="to" value={to} />
      <Field label={`Message ${name}`}><textarea name="text" rows={3} required maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <Message error={error} />
      <button className="btn" disabled={pending}>{pending ? "Sending" : "Send"}</button>
    </form>
  );
}
export function ReportThreadForm({ handle }: { handle: string }) {
  const { state, pending, onSubmit, error } = useForm(act.reportThread);
  return (
    <details className="inline-form">
      <summary>Report</summary>
      {state.ok ? <Message ok={state.ok} /> : (
        <form className="stack" onSubmit={onSubmit}>
          <input type="hidden" name="handle" value={handle} />
          <Field label="What happened?" hint="Moderators will see the last 20 messages of this conversation."><textarea name="reason" rows={2} required maxLength={600} /></Field>
          <Message error={error} />
          <button className="btn" disabled={pending}>Send report</button>
        </form>
      )}
    </details>
  );
}

/* ---------- Connected AI apps ---------- */

export function ApproveForm({ request, cancel }: { request: Record<string, string>; cancel: string }) {
  const [state, run, pending] = useActionState(act.approveApp, {});
  useEffect(() => { if (state.to) location.assign(state.to); }, [state.to]);
  return (
    <form className="stack" action={run}>
      {Object.entries(request).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Message error={state.error} />
      <div className="row"><button className="btn" disabled={pending || !!state.to}>{pending || state.to ? "Connecting" : "Allow"}</button><a className="btn btn-secondary" href={cancel}>Cancel</a></div>
    </form>
  );
}
export function CopyLine({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <div className="stack"><p className="code-box">{text}</p><button className="btn btn-secondary" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true))}><Copy weight="fill" aria-hidden />{done ? "Copied" : "Copy"}</button></div>;
}

/* ---------- Admin ---------- */

export function PickForm({ games, day }: { games: { slug: string; title: string; maker: string }[]; day: string }) {
  const { state, pending, onSubmit, error } = useForm(staff.savePick);
  const [kind, setKind] = useState<"day" | "month">("day");
  return (
    <form className="stack" onSubmit={onSubmit}>
      <input type="hidden" name="kind" value={kind} />
      <div className="tabs" role="radiogroup" aria-label="Kind of pick">
        {(["day", "month"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>Game of the {k}</button>)}
      </div>
      <Field label="Game"><select name="slug" required defaultValue=""><option value="" disabled>Choose one</option>{games.map((g) => <option key={g.slug} value={g.slug}>{g.title} (by {g.maker})</option>)}</select></Field>
      <Field label={kind === "day" ? "Day" : "Month"} hint="Pick a later one to schedule it.">
        {kind === "day" ? <input key="day" type="date" name="when" required defaultValue={day} min={day} /> : <input key="month" type="month" name="when" required defaultValue={day.slice(0, 7)} min={day.slice(0, 7)} pattern="\d{4}-\d{2}" placeholder="2027-01" />}
      </Field>
      <Field label="Why you picked it (optional)" hint="Shown next to the game."><input name="note" maxLength={160} /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn" disabled={pending}>Save pick</button>
    </form>
  );
}
export function ModeratorForm() {
  const { state, pending, onSubmit, error } = useForm(staff.addModerator);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <Field label="Username" hint="They need an account on the site first."><input name="handle" required maxLength={21} autoCapitalize="none" spellCheck={false} /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn btn-secondary" disabled={pending}>Make moderator</button>
    </form>
  );
}
export function PostForm({ post }: { post?: { slug: string; kind: string; title: string; summary: string; body: string } }) {
  const { pending, onSubmit, error } = useForm(staff.savePost);
  return (
    <form className="stack" onSubmit={onSubmit}>
      {post && <><input type="hidden" name="slug" value={post.slug} /><input type="hidden" name="kind" value={post.kind} /></>}
      {!post && <Field label="Publish in"><select name="kind"><option value="blog">Blog</option><option value="guide">Guides</option></select></Field>}
      <Field label="Title"><input name="title" required maxLength={100} defaultValue={post?.title} /></Field>
      <Field label="Summary" hint="Shown in lists and search results."><input name="summary" required maxLength={200} defaultValue={post?.summary} /></Field>
      <Field label="Text" hint="Markdown: ## for a heading, **bold**, [link text](https://…)"><textarea name="body" rows={16} required defaultValue={post?.body} /></Field>
      <Message error={error} />
      <button className="btn" disabled={pending}>{post ? "Save changes" : "Publish post"}</button>
    </form>
  );
}
export function CloseAccountForm() {
  const { state, pending, onSubmit, error } = useForm(staff.closeAccount);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <Field label="Username"><input name="handle" required maxLength={21} autoCapitalize="none" spellCheck={false} /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn btn-danger" disabled={pending}>Close account</button>
    </form>
  );
}
