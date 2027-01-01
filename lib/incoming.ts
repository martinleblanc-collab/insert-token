// Games that are too big to pass through the server. They go straight to storage with a link that works once,
// for one file and one hour. Publishing then picks them up from there. What nobody picks up is deleted after a day.
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { del, get, issueSignedToken, presignUrl } from "@vercel/blob";
import { limit, type User } from "./auth";
import { MAX_GAME, MAX_GAME_MB, siteUrl } from "./site";
import { UserError } from "./store";

const cloud = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
/** Only on a developer's own computer, where there is no Blob store. */
export const localFile = (name: string) => (cloud() || process.env.VERCEL ? null : path.join(process.cwd(), ".data", "incoming", name));
const NAME = /^[0-9a-f-]{36}\.(zip|html)$/;
const place = (user: User, id: string) => `incoming/${user.handle}/${id}`;

/** A link to send one game file to. `id` is what the form or the agent hands in when it publishes. */
export async function openUpload(user: User, name: string, size?: number): Promise<{ id: string; url: string }> {
  const kind = /\.(zip|html?)$/i.exec(name)?.[1]?.toLowerCase();
  if (!kind) throw new UserError("Upload an .html file or a .zip.");
  if (size !== undefined && size > MAX_GAME) throw new UserError(`The file is larger than ${MAX_GAME_MB} MB. Host it elsewhere and submit a link instead.`);
  await limit("incoming", 20, 60, user.handle);
  const id = `${randomUUID()}.${kind === "zip" ? "zip" : "html"}`, pathname = place(user, id);
  if (localFile("")) return { id, url: `${siteUrl()}/upload/${user.handle}/${id}` };
  const validUntil = Date.now() + 3_600_000, maximumSizeInBytes = MAX_GAME;
  const token = await issueSignedToken({ pathname, operations: ["put"], validUntil, maximumSizeInBytes });
  const { presignedUrl } = await presignUrl(token, { operation: "put", access: "private", pathname, validUntil, maximumSizeInBytes, addRandomSuffix: false, allowOverwrite: true, ttlDays: 1 });
  return { id, url: presignedUrl };
}

/** The file someone uploaded with openUpload. Only the person who asked for the link can use it. */
export async function takeUpload(user: User, id: string): Promise<File> {
  const gone = new UserError("The uploaded file isn't there. Send it again, then publish within a day.");
  if (!NAME.test(id)) throw gone;
  const local = localFile(path.join(user.handle, id));
  if (local) {
    const data = await fs.readFile(local).catch(() => null);
    if (!data) throw gone;
    return new File([new Uint8Array(data)], id);
  }
  const res = await get(place(user, id), { access: "private" }).catch(() => null);
  if (res?.statusCode !== 200) throw gone;
  return new File([await new Response(res.stream).arrayBuffer()], id);
}
export async function dropUpload(user: User, id: string) {
  const local = localFile(path.join(user.handle, id));
  // It goes away by itself after a day, so a failure here doesn't matter.
  await (local ? fs.rm(local, { force: true }) : del(place(user, id))).catch(() => {});
}
