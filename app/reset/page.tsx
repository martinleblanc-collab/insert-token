import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/login-forms";

// The address holds a private link, so it's never sent on to other sites.
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return <div className="wrap page slim"><NewPasswordForm token={String((await searchParams).t ?? "")} /></div>;
}
