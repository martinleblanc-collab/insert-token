"use client";
import Link from "next/link";
import { useActionState } from "react";
import { setAgentKey } from "@/app/member-actions";
import { CopyLine } from "./forms";

/** Makes, replaces or turns off the key a person's agents use. */
export function AgentKeyForm({ has }: { has: boolean }) {
  const [state, run, pending] = useActionState(setAgentKey, {});
  const active = has || !!state.code;
  return (
    <div className="stack">
      <p>With this key and the <Link href="/skills/insert-token">Insert Token skill</Link>, an agent such as Claude Code, Codex or Cursor can publish your games and keep them updated. It can&apos;t read your messages or change your account.</p>
      {state.code && <><p className="note note-good">Copy the key now. We can&apos;t show it again.</p><CopyLine text={`INSERT_TOKEN_KEY=${state.code}`} /><p className="muted">Put this line in a file called .env in your game&apos;s project, and never share it or put it on GitHub.</p></>}
      {state.ok && <p className="note note-good">{state.ok}</p>}
      <div className="row">
        <form action={run}><button className={active ? "btn btn-secondary" : "btn"} disabled={pending}>{active ? "Replace the key" : "Make a key"}</button></form>
        {active && !state.ok && <form action={run}><input type="hidden" name="off" value="1" /><button className="btn btn-secondary" disabled={pending}>Turn it off</button></form>}
      </div>
    </div>
  );
}
