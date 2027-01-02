import { dropUpload, takeUpload } from "@/lib/incoming";
import { originOf } from "@/lib/oauth";
import { addMedia } from "@/lib/publish";
import { UserError } from "@/lib/store";
import { isAgentKey, readAgentKey, readMediaTicket } from "@/lib/ticket";

/** Where an agent sends a cover, screenshots and a gameplay video, one file at a time. */
export async function POST(req: Request) {
  const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const code = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
    if (!code) return reply(401, { error: "The media code is missing." });
    const sent = await req.formData().catch(() => null);
    const { user, slug } = isAgentKey(code) ? { user: await readAgentKey(code), slug: String(sent?.get("slug") ?? "") } : await readMediaTicket(code);
    const upload = String(sent?.get("upload") ?? ""), file = upload ? await takeUpload(user, upload) : sent?.get("file");
    if (!(file instanceof File) || !file.size) return reply(400, { error: "Send one file as a multipart form, with type and file. Over 4 MB, POST to /publish/file first and send upload instead of file." });
    await addMedia(user, slug, String(sent!.get("type")), file, /^(yes|true|on|1)$/i.test(String(sent!.get("replace") ?? "")));
    if (upload) await dropUpload(user, upload);
    return reply(201, { added: true, page: `${originOf(req.headers)}/games/${slug}` });
  } catch (e) {
    if (e instanceof UserError) return reply(400, { error: e.message });
    console.error("media", e);
    return reply(500, { error: "Something failed on our side. Try again in a moment." });
  }
}
