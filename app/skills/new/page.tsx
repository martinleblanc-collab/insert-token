import type { Metadata } from "next";
import { SkillForm } from "@/components/forms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Share a skill", robots: { index: false } };
export default async function NewSkill() {
  await requireUser("/skills/new");
  return (
    <div className="wrap page narrow">
      <h1>Share a skill</h1>
      <p className="lead">Found a way to make your AI better at games? Write it down once, so everyone can use it.</p>
      <SkillForm />
    </div>
  );
}
