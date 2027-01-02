import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canRatePanel, GamePanel } from "@/components/game-panel";
import { Player } from "@/components/player";
import { getUser, isStaff } from "@/lib/auth";
import { getGame, type Game } from "@/lib/games";

const maySee = async (game: Game) => { const user = await getUser(); return !!user && (user.handle === game.maker || isStaff(user)); };

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await getGame((await params).slug);
  // The developer and moderators can open a game before it's public.
  if (game?.hidden && (await maySee(game))) return { title: `${game.title} (not public)`, robots: { index: false } };
  return game && !game.hidden ? { title: `Play ${game.title}`, description: game.tagline, alternates: { canonical: `/games/${game.slug}` } } : { title: "Game not found", robots: { index: false } };
}

export default async function Play({ params }: Props) {
  const game = await getGame((await params).slug);
  if (!game || (game.hidden && !(await maySee(game)))) notFound();
  if (game.kind === "link") redirect(game.url!);
  return <Player slug={game.slug} title={game.title} src={`/g/${game.slug}/${game.version}/index.html`} ask={await canRatePanel(game)} panel={<GamePanel game={game} />} />;
}
