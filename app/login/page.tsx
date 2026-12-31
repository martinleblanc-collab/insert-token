import type { Metadata } from "next";
import { LogInForm } from "@/components/forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <div className="wrap page slim"><LogInForm next={typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/"} /></div>;
}
