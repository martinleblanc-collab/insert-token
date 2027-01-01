// Files that are too big to pass through the server: games, videos and images. They go straight to storage with a link that works once,
// for one file and one hour. Publishing then picks them up from there. What nobody picks up is deleted after a day.
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { del, get, issueSignedToken, presignUrl } from "@vercel/blob";
import { limit, type User } from "./auth";
import { MAX_GAME_MB, MAX_IMAGE_MB, siteUrl } from "./site";
import { UserError } from "./store";

const cloud = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
/** Only on a developer's own computer, where there is no Blob store. */
export const localFile = (name: string) => (cloud() || process.env.VERCEL ? null : path.join(process.cwd(), ".data", "incoming", name));
export const UPLOAD_NAME = /^[0-9a-f-]{36}\.(zip|html|mp4|webm|jpg|png|webp)$/;
const place = (user: User, id: string) => `incoming/${user.handle}/${id}`;

/** A link to send one file to. `id` is what the form or the agent hands in when it publishes. */
export async function openUpload(user: User, name: string, size?: number): Promise<{ id: string; url: string }> {
  const kind = /\.(zip|html?|mp4|webm|jpe?g|png|webp)$/i.exec(name)?.[1]?.toLowerCase().replace(/^htm$/, "html").replace("jpeg", "jpg");
  if (!kind) throw new UserError("Upload a game as .html or .zip, a video as .mp4 or .webm, or an image as .jpg, .png or .webp.");
  const mb = /jpg|png|webp/.test(kind) ? MAX_IMAGE_MB : MAX_GAME_MB;
  if (size !== undefined && size > mb * 1024 * 1024) throw new UserError(`The file is larger than ${mb} MB.`);
  await limit("incoming", 40, 60, user.handle);
  const id = `${randomUUID()}.${kind}`, pathname = place(user, id);
  if (localFile("")) return { id, url: `${siteUrl()}/upload/${user.handle}/${id}` };
  const validUntil = Date.now() + 3_600_000, maximumSizeInBytes = mb * 1024 * 1024;
  const token = await issueSignedToken({ pathname, operations: ["put"], validUntil, maximumSizeInBytes });
  const { presignedUrl } = await presignUrl(token, { operation: "put", access: "private", pathname, validUntil, maximumSizeInBytes, addRandomSuffix: false, allowOverwrite: true, ttlDays: 1 });
  return { id, url: presignedUrl };
}

/** The file someone uploaded with openUpload. Only the person who asked for the link can use it. */
export async function takeUpload(user: User, id: string): Promise<File> {
  const gone = new UserError("The uploaded file isn't there. Send it again, then publish within a day.");
  if (!UPLOAD_NAME.test(id)) throw gone;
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
