import { getUser, limit } from "@/lib/auth";
import { firstToday } from "@/lib/fair";
import { getGame } from "@/lib/games";
import { markVisit } from "@/lib/pulse";
import { SITE } from "@/lib/site";
import { countVisit } from "@/lib/stats";
import { UserError } from "@/lib/store";

const NAMES: Record<string, string> = { "t.co": "x.com", "twitter.com": "x.com", "mobile.twitter.com": "x.com", "l.instagram.com": "instagram.com", "l.facebook.com": "facebook.com", "lm.facebook.com": "facebook.com", "m.facebook.com": "facebook.com", "old.reddit.com": "reddit.com", "out.reddit.com": "reddit.com", "news.ycombinator.com": "Hacker News" };
/** Keeps only the name of the site someone came from, never the page. */
function source(ref: string, here: string) {
  if (ref === "site") return SITE.name;
  try {
    const u = new URL(ref), host = u.hostname.replace(/^www\./, "");
    if (u.host === here) return SITE.name;
    if (/^https?:$/.test(u.protocol) && /^[a-z0-9.-]{3,60}$/.test(host) && host.includes(".")) return NAMES[host] ?? (/^(\w+\.)?google\.[a-z.]+$/.test(host) ? "Google" : host);
  } catch {}
  return "Direct or unknown";
}

/** Counts a visitor to the site ("@/the/page"), or a visit to a game's page, once a day per person. Sent by the page itself, so most robots don't count. */
export async function POST(req: Request) {
  const done = new Response(null, { status: 204 });
  if (req.headers.get("sec-fetch-site") !== "same-origin" || /bot|crawl|spider|preview/i.test(req.headers.get("user-agent") ?? "")) return done;
  const body = await req.text();
  if (body.length > 2500) return done;
  const [slug, ref = "", tag = ""] = body.split("\n"), here = new URL(req.url).host;
  if (slug.startsWith("@")) {
    const page = slug.slice(1);
    // Someone who was already here today keeps the source they first came from.
    if (!/^\/[a-z0-9/_-]{0,90}$/.test(page) || /^\/(admin|settings|messages|notifications|reset|email|claim|welcome)/.test(page)) return done;
    try {
      await limit("pulse", 400, 60);
      await markVisit(/^[\w .-]{2,40}$/.test(tag) ? tag : source(ref, here), page);
    } catch (e) { if (!(e instanceof UserError)) console.error("visit", e); }
    return done;
  }
  const [game, user] = await Promise.all([getGame(slug), getUser()]);
  if (!game || game.hidden || game.maker === user?.handle) return done;
  try {
    await limit("visit", 200, 60);
    if (await firstToday("visited", slug)) await countVisit(slug, source(ref, here));
  } catch (e) { if (!(e instanceof UserError)) console.error("visit", e); }
  return done;
}
