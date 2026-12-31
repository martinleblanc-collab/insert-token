import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Refresher } from "@/components/refresher";
import { requireUser } from "@/lib/auth";
import { getInbox } from "@/lib/messages";
import { when } from "@/lib/site";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };

export default async function Messages() {
  const user = await requireUser("/messages");
  const { lines } = await getInbox(user.handle);
  return (
    <div className="wrap page narrow">
      <Refresher seconds={30} />
      <h1>Messages</h1>
      {user.dmsOff && <p className="note">You&apos;ve turned messages off, so nobody can write to you. <Link href="/settings">Change this in Settings</Link>.</p>}
      {!lines.length && <p>No messages yet. Open a maker&apos;s profile and choose Message to say hello. <Link href="/makers">Meet the makers</Link>.</p>}
      <ul className="threads">
        {lines.map((l) => (
          <li key={l.with} className={l.unread ? "unread" : ""}>
            <Avatar user={{ handle: l.with, name: l.name }} size={44} />
            <div><p><Link href={`/messages/${l.with}`}>{l.name}</Link> <span className="muted">{when(l.at)}</span></p><p className="clip">{l.mine && "You: "}{l.last}</p></div>
            {l.unread > 0 && <span className="badge badge-new">{l.unread} new</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
