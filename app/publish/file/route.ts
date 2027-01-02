import { openUpload } from "@/lib/incoming";
import { MAX_GAME_MB, MAX_IMAGE_MB } from "@/lib/site";
import { UserError } from "@/lib/store";
import { whoseCode } from "@/lib/ticket";

/** For agents with a file over 4 MB, which is more than one request can carry: gives a link to send the file to, and the id to publish it with. */
export async function POST(req: Request) {
  const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const code = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
    if (!code) return reply(401, { error: "The publishing code is missing." });
    const sent = await req.formData().catch(() => null);
    const name = String(sent?.get("name") || "game.zip");
    const { id, url } = await openUpload(await whoseCode(code), name);
    return reply(201, { upload: id, send_the_file_with: `curl -sS -X PUT -T ${/^[\w.-]+$/.test(name) ? name : "FILE"} "${url}"`, then: `Publish, update or add media as usual, but send --form-string "upload=${id}" instead of the file line.`, limits: `Games and videos: ${MAX_GAME_MB} MB at most. Images: ${MAX_IMAGE_MB} MB. The link works for an hour.` });
  } catch (e) {
    if (e instanceof UserError) return reply(400, { error: e.message });
    console.error("upload", e);
    return reply(500, { error: "Something failed on our side. Try again in a moment." });
  }
}
