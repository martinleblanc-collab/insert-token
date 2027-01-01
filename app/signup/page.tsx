import type { Metadata } from "next";
import { SignUpForm } from "@/components/forms";
import { SocialLogins } from "@/components/login-forms";
import { emailOn } from "@/lib/email";
import { problemText } from "@/lib/problems";
import { loginSites } from "@/lib/social";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; problem?: string }> }) {
  const { next, problem } = await searchParams, to = typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/";
  return (
    <div className="wrap page slim">
      {problem && <p className="note note-bad">{problemText(problem)}</p>}
      <SignUpForm next={to} mails={emailOn()} />
      <SocialLogins sites={loginSites()} next={to} />
    </div>
  );
}
