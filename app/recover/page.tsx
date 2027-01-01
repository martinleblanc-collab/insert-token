import type { Metadata } from "next";
import { RecoverForm } from "@/components/forms";
import { ForgotForm } from "@/components/login-forms";
import { emailOn } from "@/lib/email";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };
export default function Page() {
  return <div className="wrap page slim">{emailOn() ? <><ForgotForm /><details className="inline-form"><summary>I have a recovery code instead</summary><RecoverForm /></details></> : <RecoverForm />}</div>;
}
