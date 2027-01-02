import Link from "next/link";
import { Featured } from "@/components/featured";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Game of the day", description: "The best new game made with AI every day, picked by our moderators, and one for each month. Free to play in your browser.", path: "/picks" });
export default function Page() {
  return (
    <div className="wrap page">
      <h1>Game of the day</h1>
      <p className="lead">A new game every day, and one for each month. <Link href="/weekly">Get the week&apos;s best by email</Link>.</p>
      <Featured />
    </div>
  );
}
