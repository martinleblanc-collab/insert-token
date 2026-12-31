import type { Metadata } from "next";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/forms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };
export default async function Page() {
  const { name, bio, link, collab, dmsOff } = await requireUser("/settings");
  return (
    <div className="wrap page slim">
      <h1>Settings</h1>
      <section><h2>Profile</h2><ProfileForm user={{ name, bio, link, collab: !!collab, dms: !dmsOff }} /></section>
      <section><h2>Password</h2><PasswordForm /></section>
      <section><details className="danger"><summary>Delete account</summary><DeleteAccountForm /></details></section>
    </div>
  );
}
