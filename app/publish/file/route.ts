import { openUpload } from "@/lib/incoming";
import { MAX_GAME_MB } from "@/lib/site";
import { UserError } from "@/lib/store";
import { whoseCode } from "@/lib/ticket";

/** For agents with a game over 4 MB: gives a link to send the file to, and the id to publish it with. */
export async function POST(req: Request) {
  const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const code = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
    if (!code) return reply(401, { error: "The publishing code is missing." });
    const sent = await req.formData().catch(() => null);
    const { id, url } = await openUpload(await whoseCode(code), String(sent?.get("name") || "game.zip"));
    return reply(201, { upload: id, send_the_file_with: `curl -sS -X PUT -T game.zip "${url}"`, then: `Publish or update as usual, but send --form-string "upload=${id}" instead of the file line.`, limits: `One .html or .zip file, ${MAX_GAME_MB} MB at most. The link works for an hour.` });
  } catch (e) {
    if (e instanceof UserError) return reply(400, { error: e.message });
    console.error("upload", e);
    return reply(500, { error: "Something failed on our side. Try again in a moment." });
  }
}
