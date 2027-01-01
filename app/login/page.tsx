import type { Metadata } from "next";
import { LogInForm } from "@/components/forms";
import { SocialLogins } from "@/components/login-forms";
import { problemText } from "@/lib/problems";
import { loginSites } from "@/lib/social";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; problem?: string }> }) {
  const { next, problem } = await searchParams, to = typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/";
  return (
    <div className="wrap page slim">
      {problem && <p className="note note-bad">{problemText(problem)}</p>}
      <LogInForm next={to} />
      <SocialLogins sites={loginSites()} next={to} />
    </div>
  );
}
