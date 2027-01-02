"use client";
import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import { GENRES, MAX_GAME, MAX_GAME_MB, MAX_SHOTS, mediaUrl, ONE_REQUEST, SERVICES, TOOLS } from "@/lib/site";
import { startUpload } from "@/app/upload-actions";
import { cropImage, Field, Message, shrink, useForm } from "./form-kit";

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
/** Sends a big file straight to storage and says how far it is. */
async function sendFile(f: File, onPart: (n: number) => void): Promise<{ id?: string; error?: string }> {
  onPart(0);
  const to = await startUpload(f.name, f.size);
  if (!to.url) return { error: to.error };
  const ok = await new Promise<boolean>((done) => {
    const x = new XMLHttpRequest();
    x.upload.onprogress = (e) => e.lengthComputable && onPart(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    x.onload = () => done(x.status >= 200 && x.status < 300);
    x.onerror = x.onabort = () => done(false);
    x.open("PUT", to.url!);
    x.send(f);
  });
  return ok ? { id: to.id } : { error: "The upload stopped. Check your connection and try again." };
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
  const [busy, setBusy] = useState(false), [part, setPart] = useState<string | null>(null);
  const options: [Source, string][] = game ? [["file", "Upload a file"], ["paste", "Paste code"], ["link", "Open my own site"]]
    : [["paste", "Paste code"], ["file", "Upload a file"], ...(from ? [] : [["link", "Link to it"] as [Source, string]])];
  // An uploaded game keeps its file unless a new one is added. A linked game needs one to move here.
  const need = !game || game.kind === "link";

  const prepare = async (form: FormData) => {
    for (const [key, what] of [["file", "game"], ["clip", "video"]]) {
      const f = form.get(key);
      if (f instanceof File && f.size > MAX_GAME) return `The ${what} is larger than ${MAX_GAME_MB} MB. ${key === "file" ? "Host it elsewhere and submit a link instead." : "Make it shorter, or use a YouTube link."}`;
    }
    setBusy(true);
    try {
      const problem = (await cropImage(form, "cover", 960, 540)) || (await shrinkShots(form));
      if (problem) return problem;
      // One request has room for a few MB. The biggest files go ahead of it, straight to storage, until the rest fits.
      const size = (v: FormDataEntryValue) => (v instanceof File ? v.size : new Blob([v]).size);
      while ([...form.values()].reduce((n, v) => n + size(v), 0) > ONE_REQUEST) {
        const [key, big] = [...form.entries()].filter(([k, v]) => v instanceof File || k === "code").sort((x, y) => size(y[1]) - size(x[1]))[0] ?? [];
        if (!key || !big) return "The text is too long to send.";
        const pasted = key === "code", field = pasted ? "file" : key;
        const f = big instanceof File ? big : new File([big.trim().replace(/^```[a-z]*\n/i, "").replace(/\n```$/, "")], "game.html");
        const sent = await sendFile(f, (n) => setPart(`Uploading the ${{ file: "game", clip: "video" }[field] ?? "images"} ${n}%`));
        if (sent.error) return sent.error;
        const others = form.getAll(key).filter((v) => v !== big);
        form.delete(key);
        for (const v of others) form.append(key, v);
        form.append("sent", `${field}:${sent.id}`);
        if (pasted) form.set("source", "file");
      }
    } finally { setBusy(false); setPart(null); }
  };
  return (
    <form className="stack game-form" onSubmit={(e) => onSubmit(e, prepare)}>
      {game && <input type="hidden" name="slug" value={game.slug} />}
      <input type="hidden" name="source" value={source} />
      {from && <input type="hidden" name="from" value={from.slug} />}
      <fieldset>
        <legend>{game ? "Where people play" : from ? "Your version" : "Your game"}</legend>
        {game && <p>{game.kind === "link" ? "The Play button opens your own site." : "People play the copy stored here. If the game needs its own server, such as for accounts, leaderboards or multiplayer, choose Open my own site."}</p>}
        {options.length > 0 && (
          <div className="tabs" role="radiogroup" aria-label="How to add the game">
            {options.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={source === k} onClick={() => setSource(k)}>{l}</button>)}
          </div>
        )}
        {source === "paste" && (
          <Field label="Game code" hint={need ? "Paste the whole HTML file your AI gave you. We host it for you." : "Only if you want to replace the game. Paste the whole HTML file."}><textarea name="code" rows={8} className="mono" spellCheck={false} required={need} placeholder="<!doctype html>…" /></Field>
        )}
        {source === "file" && (
          <Field label="Game file" hint={`${need ? "" : "Only if you want to replace the game. "}One .html file, or a .zip with index.html inside. Up to ${MAX_GAME_MB} MB. We host it for you.`}><input type="file" name="file" accept=".html,.htm,.zip" required={need} /></Field>
        )}
        {source === "link" && (
          <Field label="Address of your game" hint="The Play button opens it in a new tab."><input name="url" inputMode="url" placeholder="https://" defaultValue={game?.url} required maxLength={300} /></Field>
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
        <Field label="Gameplay video (optional)" hint={`MP4 or WebM, up to ${MAX_GAME_MB} MB. 10 to 30 seconds works best. It plays without sound.`}><input type="file" name="clip" accept="video/mp4,video/webm" /></Field>
        {game?.clip && <label className="check"><input type="checkbox" name="drop_clip" /> <span>Remove the current gameplay video</span></label>}
        <Field label="Or a link to a video (optional)" hint="YouTube or Vimeo."><input name="video" inputMode="url" maxLength={300} defaultValue={game?.video} placeholder="https://youtu.be/..." /></Field>
      </fieldset>
      {!game && <label className="check"><input type="checkbox" name="rights" required /> <span>{from ? "My changes are mine to share, and it follows" : "I made this or have the right to share it, and it follows"} <Link href="/rules" target="_blank">the rules</Link>.</span></label>}
      <Message error={error} />
      <button className="btn" disabled={pending || busy}>{part ?? (pending || busy ? (game ? "Saving" : "Publishing") : game ? "Save changes" : "Publish game")}</button>
    </form>
  );
}
