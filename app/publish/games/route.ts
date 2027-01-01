import { allGames, getComments, getReviews, loved, loves } from "@/lib/games";
import { statusOf } from "@/lib/publish";
import { originOf } from "@/lib/oauth";
import { UserError } from "@/lib/store";
import { readAgentKey } from "@/lib/ticket";

/** The key owner's games. With ?slug= it's one game with its newest reviews and comments. */
export async function GET(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    const user = await readAgentKey(/^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1] ?? "");
    const slug = new URL(req.url).searchParams.get("slug");
    const mine = (await allGames()).filter((g) => g.maker === user.handle && (!slug || g.slug === slug));
    if (slug && !mine.length) return Response.json({ error: "You have no game with that slug." }, { status: 404, headers });
    const games = mine.map((g) => ({ slug: g.slug, ...statusOf(g), title: g.title, tagline: g.tagline, genre: g.genre, controls: g.controls, hosted_here: g.kind === "hosted", url: g.url, version: g.version,
      updated: new Date(g.updated).toISOString(), loved_percent: g.ratingCount ? Math.round(loved(g) * 100) : null, ratings: g.ratingCount, page: `${originOf(req.headers)}/games/${g.slug}` }));
    if (!slug) return Response.json({ games }, { headers });
    const [reviews, comments] = await Promise.all([getReviews(slug), getComments(slug)]);
    return Response.json({ ...games[0], reviews: reviews.slice(0, 50).map((r) => ({ by: r.handle, verdict: loves(r) ? "love_it" : "needs_work", text: r.text })), comments: comments.filter((c) => !c.gone).slice(-50).map((c) => ({ by: c.handle, text: c.text })) }, { headers });
  } catch (e) {
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: 401, headers });
    throw e;
  }
}
