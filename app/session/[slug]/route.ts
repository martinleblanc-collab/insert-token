import { getUser, limit } from "@/lib/auth";
import { getGame } from "@/lib/games";
import { notify } from "@/lib/notes";
import { addReport, readReport } from "@/lib/sessions";
import { hostOf } from "@/lib/site";
import { UserError } from "@/lib/store";

/** True when the page is the game's own site. itch.io runs games from another address than the one their page has, so both of its addresses are fine there. */
function fromOwnSite(origin: string | null, url?: string) {
  const at = hostOf(origin ?? ""), own = hostOf(url);
  return !!at && !!own && (at === own || at.endsWith(`.${own}`) || (own.endsWith(".itch.io") && /(^|\.)itch\.(zone|io)$/.test(at)));
}

/**
 * A game tells how a session went. Games hosted here do it through the player page (components/player.tsx), and games
 * on their own site with the script in public/insert-token.js. Anyone can send anything to this address, so it only
 * accepts reports from those two places, a limited number from each network, and never says whether one counted.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const done = new Response(null, { status: 204 });
  if (/bot|crawl|spider|preview|headless/i.test(req.headers.get("user-agent") ?? "")) return done;
  const text = await req.text(), slug = (await params).slug;
  const report = text.length < 4000 && /^[a-z0-9-]{1,80}$/.test(slug) ? readReport(text) : null, game = report && (await getGame(slug));
  if (!report || !game || game.hidden) return done;
  const origin = req.headers.get("origin"), link = game.kind === "link";
  if (link ? !fromOwnSite(origin, game.url) : req.headers.get("sec-fetch-site") !== "same-origin") return done;
  try {
    if (!link && (await getUser())?.handle === game.maker) return done;
    await limit(`session-${slug.slice(0, 40)}`, 60, 60);
    if (await addReport(slug, game.version, report, link ? hostOf(origin!) : undefined)) await notify(game.maker, { kind: "errors", slug });
  } catch (e) { if (!(e instanceof UserError)) console.error("session", e); }
  return done;
}
