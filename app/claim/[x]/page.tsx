import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { XLogo } from "@phosphor-icons/react/dist/ssr";
import { isOn } from "@/lib/social";
import { ClaimAccount } from "@/components/from-post";
import { gamesBy } from "@/lib/action-kit";
import { getUser } from "@/lib/auth";
import { claimCode, claimedBy, getUnclaimed, goodKey } from "@/lib/unclaimed";

type Props = { params: Promise<{ x: string }>; searchParams: Promise<{ key?: string }> };
// The address can hold a private key, so it's never sent on to other sites.
export const metadata: Metadata = { title: "Claim your games", robots: { index: false }, referrer: "no-referrer" };

export default async function Claim({ params, searchParams }: Props) {
  const [{ x }, { key: raw }, user] = await Promise.all([params, searchParams, getUser()]);
  const owner = await getUnclaimed(x);
  if (!owner) {
    const by = await claimedBy(x);
    if (by) redirect(`/u/${by}`);
    notFound();
  }
  const name = owner.unclaimed ?? x, games = (await gamesBy(owner.handle)).filter((g) => !g.hidden);
  const key = String(raw ?? ""), keyed = key && goodKey(x, key) ? key : undefined;
  const next = encodeURIComponent(`/claim/${x}${keyed ? `?key=${keyed}` : ""}`);
  return (
    <div className="wrap page narrow">
      <h1>Claim your {games.length === 1 ? "game" : "games"}</h1>
      <p className="lead">We added {games.length ? games.map((g, i) => <span key={g.slug}>{i > 0 && (i === games.length - 1 ? " and " : ", ")}<Link href={`/games/${g.slug}`}>{g.title}</Link></span>) : "a game"} for @{name} on X. If that&apos;s you, take over: change the page, add pictures and answer reviews. Ratings and plays stay.</p>
      {key && !keyed && <p className="note note-bad">This link has expired. You can still claim with a post from your X account.</p>}
      {isOn("x") && !keyed && <div className="row"><a className="btn" href={user ? "/auth/x?link=1" : `/auth/x?next=${next}`}><XLogo weight="bold" aria-hidden />Claim with my X account</a></div>}
      {user ? <ClaimAccount x={name} me={user.handle} keyed={keyed} code={claimCode(user, x)} /> : <>
        <p>{isOn("x") && !keyed ? "Or do it without connecting X. " : ""}You need a free account first. It takes a username and a password.</p>
        <div className="row"><Link className="btn" href={`/signup?next=${next}`}>Create an account</Link><Link className="btn btn-secondary" href={`/login?next=${next}`}>Sign in</Link></div>
      </>}
      <p className="muted">Don&apos;t want to be here? Open the game&apos;s page, choose Report, and we&apos;ll remove it.</p>
    </div>
  );
}
