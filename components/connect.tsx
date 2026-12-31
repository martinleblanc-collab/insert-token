"use client";
import { useState } from "react";
import { CopyLine } from "./forms";

const APPS = ["Claude", "ChatGPT", "Claude Code", "Codex", "Cursor"] as const;

export function ConnectApps({ url }: { url: string }) {
  const [app, setApp] = useState<(typeof APPS)[number]>("Claude");
  const away = (href: string, label: string) => <a href={href} target="_blank" rel="noreferrer">{label}</a>;
  return (
    <div className="stack apps">
      <div className="tabs" role="radiogroup" aria-label="Your AI app">{APPS.map((a) => <button key={a} type="button" role="radio" aria-checked={a === app} onClick={() => setApp(a)}>{a}</button>)}</div>
      {app === "Claude" && <>
        <CopyLine key={app} text={url} />
        <ol>
          <li>Copy the address above.</li>
          <li>In Claude, open {away("https://claude.ai/customize/connectors", "Customize, then Connectors")}.</li>
          <li>Choose Add, then Custom. Pick Web if it asks.</li>
          <li>Name it Insert Token, paste the address and add it.</li>
          <li>Choose Connect.</li>
        </ol>
        <p className="muted">Works on every plan. The free plan has room for one custom connector. On Team and Enterprise, an owner adds it first.</p>
      </>}
      {app === "ChatGPT" && <>
        <CopyLine key={app} text={url} />
        <ol>
          <li>Copy the address above.</li>
          <li>On a computer, open {away("https://chatgpt.com/plugins", "Plugins in ChatGPT")}.</li>
          <li>Choose the plus button, then Add custom MCP server.</li>
          <li>Name it Insert Token, paste the address and choose OAuth.</li>
          <li>Accept the warning and choose Create as a plugin.</li>
        </ol>
        <p className="muted">No Add custom MCP server under the plus? Your plan or workspace doesn&apos;t have it. Use the submit page instead.</p>
      </>}
      {app === "Claude Code" && <>
        <CopyLine key={app} text={`claude mcp add --transport http insert-token ${url}`} />
        <p>Run this in your terminal. Then start Claude Code, type /mcp and choose insert-token to sign in.</p>
      </>}
      {app === "Codex" && <>
        <CopyLine key={app} text={`codex mcp add insert-token --url ${url}`} />
        <p>Run this in your terminal. If it doesn&apos;t open the sign-in page by itself, run <code className="mono">codex mcp login insert-token</code>.</p>
      </>}
      {app === "Cursor" && <>
        <CopyLine key={app} text={`{ "mcpServers": { "insert-token": { "url": "${url}" } } }`} />
        <p>Save this as <code className="mono">.cursor/mcp.json</code> in your project. Then open the MCP settings in Cursor and sign in to insert-token.</p>
      </>}
    </div>
  );
}
