import type { Metadata } from "next";
import { PressForm } from "@/components/login-forms";

// The address holds a private link, so it's never sent on to other sites.
export const metadata: Metadata = { title: "Confirm your weekly games email", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return <div className="wrap page slim"><PressForm what="weekly" token={String((await searchParams).t ?? "")} /></div>;
}
