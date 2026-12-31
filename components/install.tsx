"use client";
import { useState } from "react";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { CopyLine } from "./forms";

const FOLDERS: Record<string, string> = { "Claude Code": ".claude/skills", Codex: ".agents/skills", Cursor: ".cursor/skills", "Gemini CLI": ".gemini/skills", Copilot: ".github/skills" };
const APPS = ["Claude", "ChatGPT", ...Object.keys(FOLDERS), "Any agent"];

/** Pick a skill and an app, get the exact steps. */
export function InstallSkill({ origin, skills }: { origin: string; skills: { slug: string; title: string }[] }) {
  const [app, setApp] = useState("Claude");
  const [slug, setSlug] = useState(skills[0].slug);
  const title = skills.find((s) => s.slug === slug)!.title;
  const url = `${origin}/skills/${slug}/download`;
  const folder = FOLDERS[app];
  const get = <a className="btn" href={`/skills/${slug}/download`} download><DownloadSimple weight="bold" aria-hidden />Download {title}</a>;
  return (
    <div className="stack apps">
      <label className="field"><span className="field-label">Skill</span><select value={slug} onChange={(e) => setSlug(e.target.value)}>{skills.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></label>
      <div className="tabs" role="radiogroup" aria-label="Your AI app">{APPS.map((a) => <button key={a} type="button" role="radio" aria-checked={a === app} onClick={() => setApp(a)}>{a}</button>)}</div>
      {app === "Claude" && <>
        {get}
        <ol><li>Keep the file as a .zip.</li><li>In Claude, open <a href="https://claude.ai/customize/skills" target="_blank" rel="noreferrer">Customize, then Skills</a>.</li><li>Choose the plus button and upload the zip.</li><li>Ask for a game. Claude uses the skill when it fits.</li></ol>
        <p className="muted">No Skills there? Turn on code execution in Settings, then Capabilities.</p>
      </>}
      {app === "ChatGPT" && <>
        {get}
        <ol><li>In ChatGPT, open Plugins in the sidebar, then the Skills tab.</li><li>Choose Add, then Upload from your computer, and pick the zip.</li><li>In a chat, type @ to pick the skill, or just ask for a game.</li></ol>
        <p className="muted">No Skills tab? Your plan may not have it. Unzip the file and paste the text of SKILL.md into the chat instead.</p>
      </>}
      {folder && <>
        <CopyLine key={app + slug} text={`mkdir -p ${folder} && curl -sSL ${url} -o skill.zip && unzip -o skill.zip -d ${folder} && rm skill.zip`} />
        <p>Run this in your project folder. It puts the skill in <code className="mono">{folder}/{slug}</code>. Start a new session, and {app} finds it by itself.</p>
        <p className="muted">On Windows, use Any agent instead.</p>
      </>}
      {app === "Any agent" && <>
        <CopyLine key={slug} text={`Install the "${title}" skill for this project. Download ${url} (a zip with one folder) and unzip it into the folder where you keep skills. Read its SKILL.md, tell me in two sentences what it does, and use it when we work on the game.`} />
        <p>Paste this into any agent that can download files. It works out where the skill goes.</p>
      </>}
    </div>
  );
}
