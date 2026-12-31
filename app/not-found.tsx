import Link from "next/link";
export default function NotFound() {
  return <div className="wrap page slim"><h1>This page isn&apos;t here</h1><p>The game may have been removed, or the link has a typo.</p><Link className="btn" href="/games">Browse games</Link></div>;
}
