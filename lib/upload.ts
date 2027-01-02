import "server-only";
import { strFromU8, strToU8, unzipSync } from "fflate";
import { deleteFiles, putFile, UserError } from "./store";
import { MAX_GAME, MAX_GAME_MB, MAX_IMAGE_MB } from "./site";

const TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8", json: "application/json", map: "application/json", txt: "text/plain; charset=utf-8",
  xml: "text/xml", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif",
  webp: "image/webp", avif: "image/avif", ico: "image/x-icon", mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav",
  m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf",
  otf: "font/otf", wasm: "application/wasm", glb: "model/gltf-binary", gltf: "model/gltf+json", bin: "application/octet-stream",
  data: "application/octet-stream", pck: "application/octet-stream", atlas: "text/plain", fnt: "text/plain", tmx: "text/xml",
  csv: "text/csv", md: "text/plain; charset=utf-8",
};
export const typeOf = (name: string) => TYPES[name.split(".").pop()?.toLowerCase() ?? ""];

const MAX_FILES = 1000;
const MAX_UNPACKED_MB = 250, MAX_UNPACKED = MAX_UNPACKED_MB * 1024 * 1024;

const FIX = `Ask your AI: "Turn this into one self-contained HTML file that runs in a browser with no build step."`;

function checkHtml(html: string) {
  if (/<(script|canvas|body|svg|html)[\s>]/i.test(html)) return;
  if (/export default|useState|import .* from ['"]react/.test(html))
    throw new UserError(`That looks like a React component, which can't run on its own. ${FIX}`);
  throw new UserError(`That doesn't look like an HTML game. ${FIX}`);
}

function readZip(bytes: Uint8Array): Record<string, Uint8Array> {
  let count = 0, total = 0;
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, {
      filter: (f) => {
        if (f.name.endsWith("/") || /(^|\/)(__MACOSX|\.|node_modules\/)/.test(f.name)) return false;
        if (f.name.includes("..") || f.name.startsWith("/") || f.name.includes("\\")) throw new UserError("The zip has a file with an unsafe name.");
        if (!typeOf(f.name)) return false;
        count++; total += f.originalSize;
        if (count > MAX_FILES) throw new UserError(`The zip has more than ${MAX_FILES} files. Upload only the finished build.`);
        if (total > MAX_UNPACKED) throw new UserError(`The zip unpacks to more than ${MAX_UNPACKED_MB} MB.`);
        return true;
      },
    });
  } catch (e) {
    if (e instanceof UserError) throw e;
    throw new UserError("That zip couldn't be opened. Make a new one and try again.");
  }
  const index = Object.keys(files).filter((n) => /(^|\/)index\.html$/i.test(n)).sort((a, b) => a.split("/").length - b.split("/").length)[0];
  if (!index) throw new UserError("The zip needs an index.html file. If you used a build tool, zip the dist or build folder.");
  const base = index.slice(0, -"index.html".length);
  if (!base && files["package.json"] && Object.keys(files).some((n) => n.startsWith("src/")))
    throw new UserError("That's the source project. Run the build (npm run build) and zip the dist folder instead.");
  const out: Record<string, Uint8Array> = {};
  for (const [name, data] of Object.entries(files)) if (name.startsWith(base)) out[name === index ? "index.html" : name.slice(base.length)] = data;
  // Build tools often write "/assets/app.js". Games live in a folder here, so make those relative.
  const html = strFromU8(out["index.html"]).replace(/\b(src|href)=(["'])\/(?!\/)([^"'?#]+)/g, (m, attr, q, p) => (out[p] ? `${attr}=${q}./${p}` : m));
  out["index.html"] = strToU8(html);
  return out;
}

/** Validates what the maker sent and returns the files to store. */
export async function readGameFiles(file: File | null, pasted: string): Promise<Record<string, Uint8Array>> {
  if (pasted.trim()) {
    const code = pasted.trim().replace(/^```[a-z]*\n/i, "").replace(/\n```$/, "");
    checkHtml(code);
    return { "index.html": strToU8(code) };
  }
  if (!file?.size) throw new UserError("Choose a game file first.");
  if (file.size > MAX_GAME) throw new UserError(`The file is larger than ${MAX_GAME_MB} MB. Host it elsewhere and submit a link instead.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return readZip(bytes);
  if (!/\.html?$/i.test(file.name)) throw new UserError(`Upload an .html file or a .zip. ${FIX}`);
  checkHtml(strFromU8(bytes));
  return { "index.html": bytes };
}

export async function saveGameFiles(slug: string, version: number, files: Record<string, Uint8Array>) {
  const entries = Object.entries(files);
  for (let i = 0; i < entries.length; i += 12)
    await Promise.all(entries.slice(i, i + 12).map(([n, d]) => putFile(`games/${slug}/${version}/${n}`, d, typeOf(n)!)));
}

export const saveCover = (slug: string, version: number, file: File) => saveImage(`covers/${slug}/${version}`, file);
export const saveShot = (slug: string, id: string, file: File) => saveImage(`shots/${slug}/${id}/0`, file);
/** A short gameplay video. */
export async function saveClip(slug: string, id: string, file: File) {
  if (file.size > MAX_GAME) throw new UserError(`The video is larger than ${MAX_GAME_MB} MB. Make it shorter or smaller, or use a YouTube link.`);
  const b = new Uint8Array(await file.arrayBuffer());
  const mp4 = strFromU8(b.slice(4, 8)) === "ftyp", webm = b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3;
  if (!mp4 && !webm) throw new UserError("The video must be an MP4 or WebM file.");
  await putFile(`clips/${slug}/${id}/0`, b, mp4 ? "video/mp4" : "video/webm");
}
/** Big images are stored in the largest size we ever show, so pages stay quick. */
export async function saveImage(path: string, file: File) {
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new UserError(`The image is larger than ${MAX_IMAGE_MB} MB.`);
  const b = new Uint8Array(await file.arrayBuffer());
  const jpg = b[0] === 0xff && b[1] === 0xd8;
  const webp = strFromU8(b.slice(0, 4)) === "RIFF" && strFromU8(b.slice(8, 12)) === "WEBP";
  const png = b[0] === 0x89 && b[1] === 0x50;
  if (!jpg && !webp && !png) throw new UserError("The image must be a JPG, PNG or WebP image.");
  if (b.length > 1.5e6) {
    const { default: sharp } = await import("sharp");
    const small = await sharp(b, { limitInputPixels: 100_000_000 }).rotate().resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toBuffer().catch(() => null);
    if (!small) throw new UserError("That image couldn't be read. Try a smaller JPG or PNG.");
    return putFile(path, new Uint8Array(small), "image/webp");
  }
  await putFile(path, b, jpg ? "image/jpeg" : png ? "image/png" : "image/webp");
}

export const removeAllFiles = (slug: string) => Promise.all([deleteFiles(`games/${slug}`), deleteFiles(`covers/${slug}`), deleteFiles(`shots/${slug}`), deleteFiles(`clips/${slug}`)]);
export const removeVersion = (slug: string, version: number) => deleteFiles(`games/${slug}/${version}`);
