import { mediaHelp, publishGame, REVIEW_NOTE, statusOf } from "@/lib/publish";
import { getGame } from "@/lib/games";
import { originOf } from "@/lib/oauth";
import type { User } from "@/lib/auth";
import { UserError } from "@/lib/store";
import { isAgentKey, newTicket, readAgentKey, withTicket } from "@/lib/ticket";

/** Where the snippet on the submit page sends a game. Field names match the publish_game tool in app/mcp. */
export async function POST(req: Request) {
  const origin = originOf(req.headers);
  const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const code = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
    if (!code) return reply(401, { error: `The publishing code is missing. Copy a new snippet from ${origin}/submit` });
    const sent = await req.formData().catch(() => null);
    if (!sent) return reply(400, { error: "Send the game as a multipart form, the way the snippet shows." });
    const get = (k: string) => String(sent.get(k) ?? "");
    const yes = (k: string) => /^(yes|true|on|1)$/i.test(get(k));
    const form = new FormData();
    for (const k of ["title", "tagline", "genre", "model", "controls", "description", "prompt", "services"]) form.set(k, get(k));
    form.set("tool", get("made_with"));
    form.set("remix", yes("allow_remixes") ? "yes" : "no");
    form.set("from", get("remix_of"));
    if (yes("works_on_phones")) form.set("touch", "on");
    if (yes("owns_rights")) form.set("rights", "on");
    const file = sent.get("file"), url = get("url").trim();
    const sentBefore = get("upload").trim(), upload = !!sentBefore || (file instanceof File && file.size > 0);
    if (upload && url) return reply(400, { error: "Send either file or url, not both. Use url if the game is already online or needs its own server." });
    if (!upload && !url) return reply(400, { error: "The game is missing. Send url if it's already online or needs its own server. Otherwise send file, either one .html file or a .zip with index.html at the top. Over 4 MB, POST to /publish/file first." });
    form.set("source", upload ? "file" : "link");
    if (sentBefore) form.set("upload", sentBefore);
    else if (upload) form.set("file", file!);
    else form.set("url", url);
    const run = async (user: User) => { const slug = await publishGame(user, form); return { slug, media: newTicket(user, slug) }; };
    const { slug, media } = await (isAgentKey(code) ? readAgentKey(code).then(run) : withTicket(code, run));
    return reply(201, { submitted: true, ...statusOf((await getGame(slug))!), about_review: REVIEW_NOTE, slug, page: `${origin}/games/${slug}`, next: "Now send the cover, screenshots and gameplay video.", media: mediaHelp(origin, media) });
  } catch (e) {
    if (e instanceof UserError) return reply(400, { error: e.message });
    console.error("publish", e);
    return reply(500, { error: "Something failed on our side. Try again in a moment." });
  }
}
export const GET = (req: Request) => Response.redirect(`${originOf(req.headers)}/submit`, 302);
