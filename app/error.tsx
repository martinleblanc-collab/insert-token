"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="wrap page slim"><h1>That didn&apos;t load</h1><p>Something failed on our side. Your games and reviews are safe.</p><button className="btn" onClick={reset}>Try again</button></div>;
}
