import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteGameForm, GameForm } from "@/components/forms";
import { requireUser } from "@/lib/auth";
import { allGames, getGame, modelNames } from "@/lib/games";
import { MoveForm } from "@/components/move";
import { MediaSnippet } from "@/components/snippet";
import { requestOrigin } from "@/lib/oauth";
import { getFile } from "@/lib/store";
import { newTicket } from "@/lib/ticket";
import { linkOf } from "@/lib/video";

export const metadata: Metadata = { title: "Edit game", robots: { index: false } };

export default async function Edit({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/games/${slug}/edit`);
  const g = await getGame(slug);
  if (!g || (g.maker !== user.handle && !user.admin)) notFound();
  const { title, tagline, description, controls, prompt, genre, tool, touch, kind, url, remix, model, shots, video, clip, services } = g;
  return (
    <div className="wrap page narrow">
      <h1>Edit {g.title}</h1>
      {g.maker === user.handle && <MediaSnippet origin={await requestOrigin()} code={newTicket(user, slug)} slug={slug} title={title} />}
      <p className="note">To update the game, replace the file below. Or give your agent the <Link href="/skills/insert-token">Insert Token skill</Link> and let it do it. Ratings and reviews stay.</p>
      <GameForm game={{ slug, title, tagline, description, controls, prompt, genre, tool, touch, kind, url, remix, model, shots, clip, video: linkOf(video), services: services?.join(", ") }} models={modelNames(await allGames())} />
      <MoveForm slug={slug} away={kind === "link"} copy={kind === "link" && g.version > 0 && !!(await getFile(`games/${slug}/${g.version}/index.html`))} />
      <DeleteGameForm slug={slug} title={g.title} />
    </div>
  );
}
