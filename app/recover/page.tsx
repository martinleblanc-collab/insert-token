import type { Metadata } from "next";
import { RecoverForm } from "@/components/forms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };
export default function Page() {
  return <div className="wrap page slim"><RecoverForm /></div>;
}
