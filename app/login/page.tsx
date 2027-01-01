import type { Metadata } from "next";
import { LogInForm } from "@/components/forms";
import { CodeLoginPage } from "@/components/code-login";
import { SocialLogins } from "@/components/login-forms";
import { emailOn } from "@/lib/email";
import { problemText } from "@/lib/problems";
import { loginSites } from "@/lib/social";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; problem?: string }> }) {
  const { next, problem } = await searchParams, to = typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/";
  return (
    <div className="wrap page slim">
      {problem && <p className="note note-bad">{problemText(problem)}</p>}
      {emailOn() ? <>
        <h1>Sign in or create an account</h1>
        <CodeLoginPage next={to} />
        <SocialLogins sites={loginSites()} next={to} />
        <details className="inline-form with-password"><summary>Use a username and password</summary><LogInForm next={to} /></details>
      </> : <><LogInForm next={to} /><SocialLogins sites={loginSites()} next={to} /></>}
    </div>
  );
}
