import type { Metadata } from "next";
import { ApproveForm } from "@/components/forms";
import { isStaff, requireUser } from "@/lib/auth";
import { readAuthRequest, requestOrigin, returnTo } from "@/lib/oauth";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Connect an app", robots: { index: false } };

export default async function Authorize({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const r = readAuthRequest(q);
  if ("problem" in r) return <div className="wrap page slim"><h1>This connection didn&apos;t work</h1><p>{r.problem}</p></div>;
  const query = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1]));
  const user = await requireUser(`/authorize?${query}`);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(r.host);
  return (
    <div className="wrap page slim">
      <h1>Connect {r.app}?</h1>
      <p>You&apos;re signed in as <strong>{user.handle}</strong>. After you allow it, we send you back to <strong>{local ? "an app on this computer" : r.host}</strong>.</p>
      <div><p>It will be able to:</p><ul className="bullets"><li>publish games in your name</li><li>update games you&apos;ve published</li><li>see your games and their reviews</li></ul></div>
      {isStaff(user) && <div className="note"><p><strong>You&apos;re {user.admin ? "an admin" : "a moderator"}, so it also gets your moderation tools.</strong> It can review games, ratings, skills and reports, hide games and remove reviews and comments{user.admin ? ". It can also feature, pick, edit and delete any game, write posts, manage moderators and close accounts" : ""}. Only connect an AI app you trust.</p></div>}
      <p>It can&apos;t see your password or write reviews{isStaff(user) && user.admin ? "" : ", and it can't delete games"}. {local ? "Only continue if you started this from an app on your own computer." : "Only continue if you started this yourself and recognize that address."}</p>
      <ApproveForm request={Object.fromEntries(query)} cancel={returnTo(r, await requestOrigin(), { error: "access_denied" })} />
      <p className="muted">To disconnect later, remove {SITE.name} in the app. Changing your password here disconnects every app.</p>
    </div>
  );
}
