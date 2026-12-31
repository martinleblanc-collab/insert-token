"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Field } from "./forms";

const ASK = (title: string, idea: string, code: string) => `Here is the complete code of a browser game called "${title}". I want to make my own version of it.

What I want to change:
${idea.trim() || "Suggest three ideas first and let me pick one."}

Rules:
- Send back the whole game as one HTML file, with nothing left out
- Keep it working with touch, mouse and keyboard
- Change nothing I didn't ask for
- Give it a new name

The code:

${code}`;

/** Three steps, in the order people do them: get the code, change it, publish it. */
export function RemixSteps({ slug, title, single, long }: { slug: string; title: string; single: boolean; long: boolean }) {
  const [idea, setIdea] = useState("");
  const [code, setCode] = useState("");
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const copyable = single && !long;
  // Loaded up front, because phones only allow copying in the same moment as the tap.
  useEffect(() => { if (copyable) fetch(`/games/${slug}/code`).then((r) => (r.ok ? r.text() : "")).then(setCode, () => {}); }, [copyable, slug]);
  const copy = () => navigator.clipboard.writeText(ASK(title, idea, code)).then(() => setState("copied"), () => setState("failed"));
  const publish = `/submit?${new URLSearchParams({ remix: slug, ...(idea.trim() ? { idea: idea.trim().slice(0, 600) } : {}) })}`;
  const file = `/games/${slug}/code?download`;
  return (
    <ol className="steps">
      <li>
        <h2>Say what you want to change</h2>
        <Field label="Your idea" hint="One change is enough. You can always go further later."><textarea rows={3} maxLength={600} value={idea} onChange={(e) => { setIdea(e.target.value); setState(""); }} placeholder="Set it at night, and add a boss every ten levels" /></Field>
        <div className="row">
          {copyable ? <><button className="btn" onClick={copy} disabled={!code}>{state === "copied" ? "Copied" : "Copy idea and code"}</button><a className="btn btn-secondary" href={file} download>Download the code</a></>
            : <a className="btn" href={file} download>Download the code</a>}
        </div>
        <p className="muted" aria-live="polite">{state === "failed" ? "Your browser blocked copying. Download the code instead." : copyable ? "" : single ? "This game is too long to paste, so attach the file to your chat." : "This game has several files. Unzip it and open the folder in a tool like Claude Code or Cursor."}</p>
      </li>
      <li>
        <h2>Change it with your AI</h2>
        <p>{copyable ? "Paste it into Claude, ChatGPT or the AI you like best." : "Give the file to your AI and tell it your idea."} Play the result and ask for changes until you&apos;re happy.</p>
      </li>
      <li>
        <h2>Publish your version</h2>
        <p>Paste the new code. Your game links back to {title}, and both show up in the same family tree.</p>
        <Link className="btn btn-secondary" href={publish}>Publish your remix</Link>
      </li>
    </ol>
  );
}
