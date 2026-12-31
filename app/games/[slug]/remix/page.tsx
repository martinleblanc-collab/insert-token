import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/cover";
import { RemixSteps } from "@/components/remix";
import { getGame } from "@/lib/games";
import { canRemix, readCode } from "@/lib/remix";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await getGame((await params).slug);
  return canRemix(g) ? { title: `Remix ${g.title}`, description: `Take the code of ${g.title}, change it with your AI and publish your own version.`, robots: { index: false } } : { title: "Game not found" };
}

export default async function Remix({ params }: Props) {
  const game = await getGame((await params).slug);
  if (!canRemix(game)) notFound();
  const files = await readCode(game);
  const names = Object.keys(files);
  return (
    <div className="wrap page narrow">
      <div className="remix-top">
        <Cover game={game} />
        <div>
          <h1>Remix {game.title}</h1>
          <p className="lead">Take the code, change it with your AI and publish your own version. {game.makerName} gets the credit for the original.</p>
        </div>
      </div>
      <RemixSteps slug={game.slug} title={game.title} single={names.length === 1} long={(files["index.html"]?.length ?? 0) > 150_000} />
      <p className="muted">Is your AI app <Link href="/connect">connected to Insert Token</Link>? Then just say “Remix {game.title}”.</p>
    </div>
  );
}
