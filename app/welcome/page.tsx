import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WelcomeForm } from "@/components/login-forms";
import type { User } from "@/lib/auth";
import { emailOn } from "@/lib/email";
import { unseal } from "@/lib/sealed";
import { loginName, type Identity } from "@/lib/social";
import { getDoc } from "@/lib/store";

export const metadata: Metadata = { title: "Choose a username", robots: { index: false } };

export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const who = unseal<Identity>("newcomer", (await cookies()).get("newcomer")?.value), { next } = await searchParams;
  if (!who) redirect("/login?problem=expired");
  const wish = (who.username || who.name).normalize("NFKD").toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20);
  const free = wish.length >= 3 && !(await getDoc<User>(`users/${wish}`)) ? wish : "";
  return <div className="wrap page slim"><WelcomeForm site={loginName(who.p)} handle={free} email={who.email ?? ""} next={typeof next === "string" ? next : "/"} mails={emailOn()} /></div>;
}
