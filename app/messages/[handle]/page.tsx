import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { toggleBlock } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { MessageForm, ReportThreadForm } from "@/components/forms";
import { Refresher } from "@/components/refresher";
import { requireUser, type User } from "@/lib/auth";
import { getInbox, getThread, markRead, validHandle, whyNot } from "@/lib/messages";
import { TIME_ZONE } from "@/lib/site";
import { getDoc } from "@/lib/store";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };
const stamp = (at: number) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });

export default async function Thread({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const me = await requireUser(`/messages/${handle}`);
  const other = validHandle(handle) ? await getDoc<User>(`users/${handle}`) : null;
  if (!other || handle === me.handle) notFound();
  const [thread, problem, inbox] = await Promise.all([getThread(me.handle, handle), whyNot(me, other), getInbox(me.handle)]);
  await markRead(me.handle, handle);
  const blocked = inbox.blocked.includes(handle);
  return (
    <div className="wrap page narrow">
      <Refresher seconds={12} toEnd={thread.at(-1)?.id} />
      <p><Link href="/messages">All messages</Link></p>
      <div className="who"><Avatar user={other} size={52} /><h1><Link href={`/u/${handle}`}>{other.name}</Link></h1></div>
      {!thread.length && <p className="muted">This is the start of your conversation.</p>}
      <ol className="chat">
        {thread.map((m) => (
          <li key={m.id} className={m.from === me.handle ? "mine" : ""}><span className="sr">{m.from === me.handle ? "You" : other.name}:</span><p className="pre">{m.text}</p><time>{stamp(m.at)}</time></li>
        ))}
      </ol>
      <div id="end" />
      {problem ? <p className="note">{problem}</p> : <MessageForm to={handle} name={other.name} />}
      <div className="row small">
        <form action={toggleBlock}><input type="hidden" name="handle" value={handle} /><input type="hidden" name="on" value={blocked ? "" : "1"} /><button className="link">{blocked ? "Unblock" : "Block"} {other.name}</button></form>
        {thread.some((m) => m.from === handle) && <ReportThreadForm handle={handle} />}
      </div>
    </div>
  );
}
