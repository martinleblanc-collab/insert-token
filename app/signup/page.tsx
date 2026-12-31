import type { Metadata } from "next";
import { SignUpForm } from "@/components/forms";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <div className="wrap page slim"><SignUpForm next={typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/"} /></div>;
}
