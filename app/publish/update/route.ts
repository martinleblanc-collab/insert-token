import { originOf } from "@/lib/oauth";
import { patchGame } from "@/lib/publish";
import { UserError } from "@/lib/store";
import { readAgentKey } from "@/lib/ticket";

const FIELDS = ["title", "tagline", "genre", "made_with", "model", "controls", "description", "prompt", "services", "url", "allow_remixes", "works_on_phones"];

/** Changes a game the key's owner has published. Send slug and only what should change. */
export async function POST(req: Request) {
  const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const user = await readAgentKey(/^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1] ?? "");
    const sent = await req.formData().catch(() => null);
    const slug = String(sent?.get("slug") ?? "");
    if (!sent || !slug) return reply(400, { error: "Send a multipart form with slug and what should change." });
    const file = sent.get("file");
    const upload = file instanceof File && file.size ? file : undefined;
    const fields = Object.fromEntries(FIELDS.filter((k) => sent.has(k)).map((k) => [k, String(sent.get(k))]));
    if (!upload && !Object.keys(fields).length) return reply(400, { error: "There is nothing to change. Send a file or at least one field." });
    await patchGame(user, slug, fields, upload);
    return reply(200, { updated: true, slug, page: `${originOf(req.headers)}/games/${slug}` });
  } catch (e) {
    if (e instanceof UserError) return reply(400, { error: e.message });
    console.error("update", e);
    return reply(500, { error: "Something failed on our side. Try again in a moment." });
  }
}
