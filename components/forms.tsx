"use client";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Copy } from "@phosphor-icons/react/dist/ssr";
import type { FormState } from "@/app/actions";
import * as act from "@/app/actions";
import { GENRES, MAX_SHOTS, MAX_UPLOAD, mediaUrl, SERVICES, TOOLS } from "@/lib/site";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

/** Keeps what people typed when the server returns an error, which React's form actions would clear. */
function useForm(action: Action) {
  const [state, run, pending] = useActionState(action, {});
  const [local, setLocal] = useState("");
  const onSubmit = (e: FormEvent<HTMLFormElement>, prepare?: (f: FormData) => Promise<string | void>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLocal("");
    void (async () => {
      const problem = await prepare?.(form);
      if (problem) return setLocal(problem);
      startTransition(() => run(form));
    })();
  };
  return { state, pending, onSubmit, error: local || state.error, fail: setLocal };
}
const Message = ({ error, ok }: { error?: string; ok?: string }) => (
  <div aria-live="polite">{error ? <p className="note note-bad">{error}</p> : ok ? <p className="note note-good">{ok}</p> : null}</div>
);
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span className="field-label">{label}</span>{hint && <span className="hint">{hint}</span>}{children}</label>;
}

/* ---------- Accounts ---------- */

function RecoveryCode({ code, next, lead }: { code: string; next: string; lead: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="stack">
      <h1>{lead}</h1>
      <p>Save this recovery code. It&apos;s the only way back in if you forget your password, and we can&apos;t show it again.</p>
      <p className="code-box">{code}</p>
      <div className="row">
        <button className="btn btn-secondary" onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}>{copied ? "Copied" : "Copy code"}</button>
        <Link className="btn" href={next}>I&apos;ve saved it</Link>
      </div>
    </div>
  );
}
const Username = () => <input name="handle" required minLength={3} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} />;

export function SignUpForm({ next }: { next: string }) {
  const { state, pending, onSubmit, error } = useForm(act.signUp);
  if (state.code) return <RecoveryCode code={state.code} next={next} lead="You're in" />;
  return (
    <form className="stack" onSubmit={onSubmit}>
      <h1>Create an account</h1>
      <Field label="Username" hint="3 to 20 letters, numbers or underscores. Everyone can see it."><Username /></Field>
      <Field label="Password" hint="At least 8 characters."><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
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
export function PasswordForm() {
  const { state, pending, onSubmit, error } = useForm(act.changePassword);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" /></Field>
      <Field label="New password" hint="At least 8 characters."><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn" disabled={pending}>Change password</button>
    </form>
  );
}
export function DeleteAccountForm() {
  const { pending, onSubmit, error } = useForm(act.deleteAccount);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <p>This removes your account, your games and your reviews. It can&apos;t be undone.</p>
      <Field label="Your password"><input name="current" type="password" required autoComplete="current-password" /></Field>
      <Message error={error} />
      <button className="btn btn-danger" disabled={pending}>Delete my account</button>
    </form>
  );
}

/* ---------- Games ---------- */

/** Replaces the picked image in the form with a small, cropped copy. Returns a message if it can't be read. */
async function cropImage(form: FormData, key: string, w: number, h: number) {
  const f = form.get(key);
  form.delete(key);
  if (!(f instanceof File) || !f.size) return;
  try { form.set(key, await shrink(f, w, h), "image.jpg"); } catch { return "That image couldn't be read. Try a JPG or PNG."; }
}
/** Makes every new screenshot small enough to send, in its own proportions. */
async function shrinkShots(form: FormData) {
  const list = form.getAll("shots").filter((f): f is File => f instanceof File && f.size > 0);
  form.delete("shots");
  if (list.length > MAX_SHOTS) return `Choose up to ${MAX_SHOTS} screenshots.`;
  for (const f of list) {
    try {
      const img = await createImageBitmap(f);
      const s = Math.min(1, 1280 / Math.max(img.width, img.height));
      form.append("shots", await shrink(f, Math.round(img.width * s), Math.round(img.height * s)), "shot.jpg");
    } catch { return "One of the screenshots couldn't be read. Try JPG or PNG images."; }
  }
}
async function shrink(file: File, w: number, h: number): Promise<Blob> {
  const img = await createImageBitmap(file);
  const s = Math.max(w / img.width, h / img.height);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), "image/jpeg", 0.85));
}

type Editable = {
  slug: string; title: string; tagline: string; description: string; controls: string; prompt: string;
  genre: string; tool: string; touch: boolean; kind: string; url?: string; remix?: boolean; model?: string; shots?: string[]; video?: string; clip?: string; services?: string;
};
type Source = "file" | "paste" | "link";

/** What a remix starts with: the original's facts and the idea typed on the remix page. */
type From = { slug: string; title: string; genre: string; controls: string; touch: boolean; idea: string };

export function GameForm({ game, from, models }: { game?: Editable; from?: From; models: string[] }) {
  const { pending, onSubmit, error } = useForm(game ? act.editGame : act.submitGame);
  const [source, setSource] = useState<Source>(game?.kind === "link" ? "link" : game ? "file" : "paste");
  const [busy, setBusy] = useState(false);
  const options: [Source, string][] = game
    ? game.kind === "hosted" ? [["file", "Upload a file"], ["paste", "Paste code"]] : []
    : [["paste", "Paste code"], ["file", "Upload a file"], ...(from ? [] : [["link", "Link to it"] as [Source, string]])];

  const prepare = async (form: FormData) => {
    const f = form.get("file");
    if (f instanceof File && f.size > MAX_UPLOAD) return "The file is larger than 4 MB. Host it elsewhere and submit a link instead.";
    setBusy(true);
    try {
      const problem = (await cropImage(form, "cover", 960, 540)) || (await shrinkShots(form));
      const total = [...form.values()].reduce((n, v) => n + (v instanceof File ? v.size : 0), 0);
      return problem || (total > 4.3e6 ? "The game and the images are too big to send together. Publish the game first, then add the images and video under Edit." : undefined);
    } finally { setBusy(false); }
  };
  return (
    <form className="stack game-form" onSubmit={(e) => onSubmit(e, prepare)}>
      {game && <input type="hidden" name="slug" value={game.slug} />}
      <input type="hidden" name="source" value={source} />
      {from && <input type="hidden" name="from" value={from.slug} />}
      <fieldset>
        <legend>{game ? (game.kind === "link" ? "The link" : "Replace the game file (optional)") : from ? "Your version" : "Your game"}</legend>
        {options.length > 0 && (
          <div className="tabs" role="radiogroup" aria-label="How to add the game">
            {options.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={source === k} onClick={() => setSource(k)}>{l}</button>)}
          </div>
        )}
        {source === "paste" && game?.kind !== "house" && (
          <Field label="Game code" hint="Paste the whole HTML file your AI gave you."><textarea name="code" rows={8} className="mono" spellCheck={false} required={!game} placeholder="<!doctype html>…" /></Field>
        )}
        {source === "file" && game?.kind !== "house" && (
          <Field label="Game file" hint="One .html file, or a .zip with index.html inside. Up to 4 MB."><input type="file" name="file" accept=".html,.htm,.zip" required={!game} /></Field>
        )}
        {source === "link" && (
          <Field label="Link" hint="The game opens on your site in a new tab."><input name="url" inputMode="url" placeholder="https://" defaultValue={game?.url} required maxLength={300} /></Field>
        )}
        {!game && <p className="hint">Not sure what you have? See <Link href="/guides/get-ready-to-upload" target="_blank">how to get your game ready</Link>.</p>}
      </fieldset>
      <fieldset>
        <legend>About it</legend>
        <Field label="Title" hint={from && `Pick a new name. ${from.title} is taken.`}><input name="title" defaultValue={game?.title} required maxLength={40} /></Field>
        <Field label="Short description" hint="What the player does, in one sentence."><input name="tagline" defaultValue={game?.tagline} required maxLength={90} /></Field>
        <div className="two">
          <Field label="Genre"><select name="genre" defaultValue={game?.genre ?? from?.genre ?? ""} required><option value="" disabled>Choose one</option>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></Field>
          <Field label="AI you used"><select name="tool" defaultValue={game?.tool ?? ""} required><option value="" disabled>Choose one</option>{TOOLS.map((t) => <option key={t}>{t}</option>)}</select></Field>
        </div>
        <Field label="Model (optional)" hint="The one that wrote most of the code. It counts toward the model leaderboard."><input name="model" list="models" defaultValue={game?.model} maxLength={40} placeholder="Claude Opus 5.6" autoComplete="off" /></Field>
        <datalist id="models">{models.map((m) => <option key={m} value={m} />)}</datalist>
        <Field label="Other services you used (optional)" hint="For art, music, voices or 3D models. Separate them with commas."><input name="services" defaultValue={game?.services} maxLength={400} placeholder={SERVICES.slice(0, 3).join(", ")} /></Field>
        <Field label="How to play" hint="Keys, taps and the goal."><textarea name="controls" rows={2} defaultValue={game?.controls ?? from?.controls} required maxLength={300} /></Field>
        <Field label="More about the game (optional)"><textarea name="description" rows={4} defaultValue={game?.description} maxLength={3000} /></Field>
        <label className="check"><input type="checkbox" name="touch" defaultChecked={game?.touch ?? from?.touch} /> <span>It works on phones</span></label>
      </fieldset>
      <fieldset>
        <legend>Extras</legend>
        {source !== "link" && (
          <Field label="Can others remix it?" hint="If yes, anyone can take the code and publish their own version. Yours is always credited.">
            <select name="remix" required defaultValue={game ? (game.remix ? "yes" : "no") : ""}><option value="" disabled>Choose one</option><option value="yes">Yes, with credit to me</option><option value="no">No</option></select>
          </Field>
        )}
        <Field label="The prompt that started it (optional)" hint="Players love seeing this, and it helps the next maker."><textarea name="prompt" rows={5} defaultValue={game?.prompt ?? from?.idea} maxLength={6000} /></Field>
        <Field label="Cover image (optional)" hint="We crop it to 16:9. Without one, we draw a cover for you."><input type="file" name="cover" accept="image/png,image/jpeg,image/webp" /></Field>
        {!!game?.shots?.length && <div className="field"><span className="field-label">Your screenshots</span><span className="hint">Tick the ones you want to remove.</span><span className="shots">{game.shots.map((id, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <label key={id}><img src={mediaUrl("s", game.slug, id)} alt={`Screenshot ${i + 1}`} /><input type="checkbox" name="drop" value={id} aria-label={`Remove screenshot ${i + 1}`} /></label>
        ))}</span></div>}
        <Field label={game?.shots?.length ? "Add screenshots (optional)" : "Screenshots (optional)"} hint={`Up to ${MAX_SHOTS} in total. They show on the game's page.`}><input type="file" name="shots" multiple accept="image/png,image/jpeg,image/webp" /></Field>
        <Field label="Gameplay video (optional)" hint="MP4 or WebM, up to 4 MB. 10 to 30 seconds works best. It plays without sound."><input type="file" name="clip" accept="video/mp4,video/webm" /></Field>
        {game?.clip && <label className="check"><input type="checkbox" name="drop_clip" /> <span>Remove the current gameplay video</span></label>}
        <Field label="Or a link to a video (optional)" hint="YouTube or Vimeo."><input name="video" inputMode="url" maxLength={300} defaultValue={game?.video} placeholder="https://youtu.be/..." /></Field>
      </fieldset>
      {!game && <label className="check"><input type="checkbox" name="rights" required /> <span>{from ? "My changes are mine to share, and it follows" : "I made this or have the right to share it, and it follows"} <Link href="/rules" target="_blank">the rules</Link>.</span></label>}
      <Message error={error} />
      <button className="btn" disabled={pending || busy}>{pending || busy ? (game ? "Saving" : "Publishing") : game ? "Save changes" : "Publish game"}</button>
    </form>
  );
}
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
export function PickForm({ games, day }: { games: { slug: string; title: string; maker: string }[]; day: string }) {
  const { state, pending, onSubmit, error } = useForm(act.savePick);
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
  const { state, pending, onSubmit, error } = useForm(act.addModerator);
  return (
    <form className="stack" onSubmit={onSubmit}>
      <Field label="Username" hint="They need an account on the site first."><input name="handle" required maxLength={21} autoCapitalize="none" spellCheck={false} /></Field>
      <Message error={error} ok={state.ok} />
      <button className="btn btn-secondary" disabled={pending}>Make moderator</button>
    </form>
  );
}
export function PostForm({ post }: { post?: { slug: string; kind: string; title: string; summary: string; body: string } }) {
  const { pending, onSubmit, error } = useForm(act.savePost);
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
