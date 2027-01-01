import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canRatePanel, GamePanel } from "@/components/game-panel";
import { Player } from "@/components/player";
import { getUser, isStaff } from "@/lib/auth";
import { getGame } from "@/lib/games";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await getGame((await params).slug);
  return game && !game.hidden ? { title: `Play ${game.title}`, description: game.tagline, alternates: { canonical: `/games/${game.slug}` } } : { title: "Game not found", robots: { index: false } };
}

export default async function Play({ params }: Props) {
  const game = await getGame((await params).slug);
  if (!game) notFound();
  if (game.hidden) {
    const user = await getUser();
    if (!user || (user.handle !== game.maker && !isStaff(user))) notFound();
  }
  if (game.kind === "link") redirect(game.url!);
  return <Player slug={game.slug} title={game.title} src={`/g/${game.slug}/${game.version}/index.html`} ask={await canRatePanel(game)} panel={<GamePanel game={game} />} />;
}
