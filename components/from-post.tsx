"use client";
import { startTransition, useActionState, useState } from "react";
import { Copy, XLogo } from "@phosphor-icons/react/dist/ssr";
import { addXGame, claimAccount, readXPost } from "@/app/claim-actions";
import { GENRES, TOOLS } from "@/lib/site";
import { cropImage, Field, Message, useForm } from "./form-kit";

/** For admins: paste a post, check what we found, publish. */
export function FromPost({ models }: { models: string[] }) {
  const [{ draft, error }, read, reading] = useActionState(readXPost, {});
  return (
    <>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); const form = new FormData(e.currentTarget); startTransition(() => read(form)); }}>
        <Field label="Link to the post on X" hint="The post should link to a game that people can play."><input name="post" inputMode="url" required maxLength={300} placeholder="https://x.com/name/status/123" autoComplete="off" /></Field>
        <Message error={error} />
        <div className="row"><button className={draft ? "btn btn-secondary" : "btn"} disabled={reading}>{reading ? "Reading the post" : draft ? "Read another post" : "Read the post"}</button></div>
      </form>
      {draft && !reading && <Check key={draft.post} draft={draft} models={models} />}
    </>
  );
}

function Check({ draft: d, models }: { draft: NonNullable<Awaited<ReturnType<typeof readXPost>>["draft"]>; models: string[] }) {
  const { pending, onSubmit, error } = useForm(addXGame);
  const [picture, setPicture] = useState(d.image);
  return (
    <form className="stack game-form" onSubmit={(e) => onSubmit(e, (f) => cropImage(f, "cover", 960, 540))}>
      <h2>Check it and publish</h2>
      <blockquote className="reply pre"><strong>{d.name}</strong> <span className="muted">@{d.handle}</span>{"\n"}{d.text}</blockquote>
      {d.warn && <p className="note note-bad">{d.warn}</p>}
      <input type="hidden" name="post" value={d.post} />
      <input type="hidden" name="image" value={picture} />
      <Field label="Address of the game" hint="The Play button opens it in a new tab. We never copy the game."><input name="url" inputMode="url" required maxLength={300} defaultValue={d.url} placeholder="https://" /></Field>
      <Field label="Title"><input name="title" required maxLength={40} defaultValue={d.title} /></Field>
      <Field label="Short description" hint="What the player does, in one sentence."><input name="tagline" required maxLength={90} defaultValue={d.tagline} /></Field>
      <div className="two">
        <Field label="Genre"><select name="genre" defaultValue={d.genre} required><option value="" disabled>Choose one</option>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></Field>
        <Field label="AI they used" hint="Choose Other if the post doesn't say."><select name="tool" defaultValue={d.tool} required><option value="" disabled>Choose one</option>{TOOLS.map((t) => <option key={t}>{t}</option>)}</select></Field>
      </div>
      <Field label="Model (optional)" hint="Only if they said it. It counts toward the model leaderboard."><input name="model" list="models" maxLength={40} autoComplete="off" /></Field>
      <datalist id="models">{models.map((m) => <option key={m} value={m} />)}</datalist>
      <Field label="How to play (optional)" hint="Keys, taps and the goal."><textarea name="controls" rows={2} maxLength={300} /></Field>
      <label className="check"><input type="checkbox" name="touch" /> <span>It works on phones</span></label>
      {picture && <div className="field"><span className="field-label">Cover</span><span className="hint">The picture their page uses when it&apos;s shared.</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="post-cover" src={picture} alt="The picture from the game's page" referrerPolicy="no-referrer" onError={() => setPicture("")} />
        <button type="button" className="link" onClick={() => setPicture("")}>Don&apos;t use this picture</button></div>}
      <Field label={picture ? "Use another picture (optional)" : "Cover image (optional)"} hint="We crop it to 16:9. Without one, we draw a cover."><input type="file" name="cover" accept="image/png,image/jpeg,image/webp" /></Field>
      <Message error={error} />
      <button className="btn" disabled={pending}>{pending ? "Publishing" : `Publish for @${d.handle}`}</button>
      <p className="hint">It goes public right away, marked as added by us and not claimed. You get a message you can send to @{d.handle}.</p>
    </form>
  );
}

export function CopyText({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState("");
  return <button type="button" className="btn btn-secondary btn-sm" aria-live="polite" onClick={() => navigator.clipboard.writeText(text).then(() => setDone("Copied"), () => setDone("Couldn't copy"))}><Copy weight="fill" aria-hidden />{done || label}</button>;
}

export function ClaimAccount({ x, me, keyed, code }: { x: string; me: string; keyed?: string; code: string }) {
  const { pending, onSubmit, error } = useForm(claimAccount);
  const text = `Claiming my games on Insert Token: ${code}`;
  return (
    <form className="stack" onSubmit={(e) => onSubmit(e)}>
      <input type="hidden" name="x" value={x} />
      {keyed ? <input type="hidden" name="key" value={keyed} /> : (
        <ol className="steps">
          <li><h2>Post this from @{x}</h2><p>It shows us that the account is yours. You can delete the post afterwards.</p><pre className="code">{text}</pre>
            <div className="row"><a className="btn btn-secondary btn-sm" href={`https://x.com/intent/post?${new URLSearchParams({ text })}`} target="_blank" rel="noopener noreferrer"><XLogo weight="bold" aria-hidden />Post it on X</a><CopyText text={text} label="Copy the text" /></div></li>
          <li><h2>Paste the link to your post</h2><Field label="Link to your post"><input name="post" inputMode="url" required maxLength={300} placeholder={`https://x.com/${x}/status/123`} autoComplete="off" /></Field></li>
        </ol>
      )}
      <Message error={error} />
      <div className="row"><button className="btn" disabled={pending}>{pending ? "Claiming" : `Claim as ${me}`}</button></div>
    </form>
  );
}
