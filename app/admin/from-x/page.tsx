import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/crumbs";
import { FromPost } from "@/components/from-post";
import { requireUser } from "@/lib/auth";
import { modelNames, publicGames } from "@/lib/games";

export const metadata: Metadata = { title: "Add a game from X", robots: { index: false } };

export default async function Page() {
  if (!(await requireUser("/admin/from-x")).admin) notFound();
  return (
    <div className="wrap page narrow">
      <Crumbs items={[["Admin", "/admin"]]} here="Add a game from X" />
      <h1>Add a game from X</h1>
      <p className="lead">Found a good game in a post? Add it with the developer&apos;s name on it. They can claim it later and take over.</p>
      <FromPost models={modelNames(await publicGames())} />
    </div>
  );
}
