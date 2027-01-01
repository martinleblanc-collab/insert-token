import Link from "next/link";
import { CheckCircle, Circle } from "@phosphor-icons/react/dist/ssr";
import { closeChecklist } from "@/app/member-actions";
import { CopyText } from "@/components/from-post";
import type { User } from "@/lib/auth";
import { checklist } from "@/lib/checklist";
import type { Game } from "@/lib/games";
import { siteUrl } from "@/lib/site";

/** What a developer has left to do. Goes away when everything is done, or when they close it. */
export async function Checklist({ user, game, wide }: { user: User; game?: Game; wide?: boolean }) {
  if (game?.listOff) return null;
  const steps = await checklist(user, game), done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const open = !!game && !game.hidden;
  return (
    <section className={wide ? "todo is-wide" : "todo"} aria-labelledby="todo-title">
      <div className="todo-top"><h2 id="todo-title">{game ? "Get your game ready" : "Get started"}</h2><p>{done} of {steps.length} done</p></div>
      <div className="todo-bar" aria-hidden="true"><i style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      <ol>{steps.map((s) => (
        <li key={s.id} className={s.done ? "is-done" : undefined}>
          {s.done ? <CheckCircle weight="fill" aria-hidden /> : <Circle weight="bold" aria-hidden />}
          <div><strong>{s.href && !s.done ? <Link href={s.href}>{s.title}</Link> : s.title}{s.done && <span className="sr"> (done)</span>}</strong>
            {!s.done && <p>{s.text}</p>}
            {!s.done && s.id === "players" && open && <CopyText text={`${siteUrl()}/games/${game.slug}`} label="Copy the link" />}</div>
        </li>
      ))}</ol>
      {game && <form action={closeChecklist} className="small"><input type="hidden" name="slug" value={game.slug} /><button className="link">Hide this list</button></form>}
    </section>
  );
}
