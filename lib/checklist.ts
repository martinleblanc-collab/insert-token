// The developer's checklist. Nobody ticks anything: each step looks at what's really there.
import "server-only";
import type { User } from "./auth";
import { emailOn } from "./email";
import { getPlayers, type Game } from "./games";
import { statsKey, type StatsDoc } from "./stats";
import { getDoc } from "./store";

export type Step = { id: string; title: string; text: string; href?: string; done: boolean };
export const FIRST_PLAYERS = 5;

/** What's left to do for a game, or for someone who hasn't published one yet. */
export async function checklist(user: User, game?: Game): Promise<Step[]> {
  const [stats, players] = game ? await Promise.all([getDoc<StatsDoc>(statsKey(game.slug)), getPlayers()]) : [null, {} as Record<string, number>];
  const page = game && `/games/${game.slug}`, people = game ? players[game.slug] ?? 0 : 0, state = game?.review?.state;
  const link = game?.kind === "link";
  return [
    { id: "publish", title: "Publish your game", done: !!game && !state, href: !game ? "/submit" : state === "changes" ? `${page}/edit` : undefined,
      text: !game ? "Upload it, link to your own site, or let your AI do it." : state === "changes" ? "The moderator asked for changes. Update the game and it goes back to review." : state === "rejected" ? "This game was turned down." : "A moderator is looking at it. You'll get a notification when it's public." },
    { id: "pictures", title: "Add screenshots or a video", done: !!(game?.shots?.length || game?.clip || game?.video), href: page && `${page}/edit#media`, text: "People decide from the picture. Your AI can make them for you." },
    link || !game
      ? { id: "analytics", title: "Add free game analytics", done: !!stats?.heard, href: page && `${page}/stats#inside`, text: game ? "Add one line to your site to see how long people play and what breaks." : "See how long people play, where they stop and what breaks." }
      : { id: "analytics", title: "See how far people get", done: Object.values(stats?.days ?? {}).some((d) => Object.keys(d.ev ?? {}).length > 0), href: `${page}/stats#steps`, text: "We already count play time and errors. Mark your levels to see where people stop." },
    { id: "profile", title: "Say who you are", done: !!(user.bio || user.link), href: "/settings#profile", text: "Add a short text or a link, so players can find more from you." },
    ...(emailOn() ? [{ id: "email", title: "Add your email", done: !!user.email, href: "/settings#email", text: user.newEmail ? "Open the link we sent you to confirm your address." : "Hear about reviews, comments and errors in your game." }] : []),
    { id: "players", title: `Get your first ${FIRST_PLAYERS} players`, done: people >= FIRST_PLAYERS, text: people ? `${people} so far. Share the link with friends or where you talk about games.` : "Share the link with friends or where you talk about games." },
  ];
}
