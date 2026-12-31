// Reads a public post on X, and the page it links to.
import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { UserError } from "./store";

/** X's official, open way to read one post: https://docs.x.com/x-for-websites/oembed-api */
const OEMBED = process.env.X_OEMBED ?? "https://publish.x.com/oembed";
/** Only for tests on a developer's own computer. */
const LOCAL = !process.env.VERCEL && process.env.ALLOW_LOCAL_FETCH === "1";
const AGENT = "Mozilla/5.0 (compatible; InsertToken/1.0; +https://www.inserttoken.games/about)";

export type XPost = { url: string; handle: string; name: string; text: string; links: string[] };

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
const char = (n: number) => (n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "");
export const plain = (html: string) => html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "")
  .replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi, (all, hex, dec, name) => (hex ? char(parseInt(hex, 16)) : dec ? char(Number(dec)) : NAMED[name.toLowerCase()] ?? all)).trim();

export async function readPost(address: string): Promise<XPost> {
  const m = address.trim().match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w{1,15}|i\/web)\/status\/(\d{5,25})/i);
  if (!m) throw new UserError("Paste the link to one post, such as https://x.com/name/status/123.");
  const post = `https://x.com/${m[1]}/status/${m[2]}`;
  let res: Response;
  try {
    res = await fetch(`${OEMBED}?${new URLSearchParams({ url: post, omit_script: "true", dnt: "true", hide_thread: "true" })}`, { signal: AbortSignal.timeout(10_000), cache: "no-store", headers: { "User-Agent": AGENT } });
  } catch { throw new UserError("X didn't answer. Try again in a minute."); }
  if (res.status === 404 || res.status === 403) throw new UserError("X can't show that post. It may be deleted, or the account may be private.");
  const data = res.ok ? await res.json().catch(() => null) as { author_name?: string; author_url?: string; html?: string } | null : null;
  // Whoever X says wrote it, not whoever the pasted address names.
  const handle = data?.author_url?.match(/^https:\/\/(?:x|twitter)\.com\/(\w{1,15})\/?$/i)?.[1];
  if (!data || !handle) throw new UserError("X didn't answer. Try again in a minute.");
  const body = data.html?.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "";
  const links = [...body.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].filter(([, href, label]) => !/^\s*[@#$]|pic\.(twitter|x)\.com/i.test(plain(label)) && /^https?:/i.test(href)).map(([, href]) => plain(href));
  return { url: `https://x.com/${handle}/status/${m[2]}`, handle, name: plain(data.author_name ?? handle).slice(0, 40) || handle, text: plain(body), links };
}

/* ---------- Pages and pictures on other sites ---------- */

const PRIVATE = /^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\.|^198\.1[89]\.|^::|^f[cd]|^fe[89ab]|^ff|^64:ff9b:/i;
/** Never lets an address from a post reach something that isn't on the public web. */
async function allowed(u: URL) {
  if (LOCAL) return;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (u.protocol !== "https:" || u.port || u.username || isIP(host) || !host.includes(".")) throw new UserError("That link doesn't lead to a normal website.");
  const found = await lookup(host, { all: true }).catch(() => []);
  if (!found.length || found.some((a) => PRIVATE.test(a.address))) throw new UserError("That website can't be reached.");
}
async function get(address: string, accept: string, max: number) {
  let url = new URL(address);
  const signal = AbortSignal.timeout(12_000);
  for (let hop = 0; hop < 6; hop++) {
    if (url.protocol === "http:" && !LOCAL) url.protocol = "https:";
    await allowed(url);
    const res = await fetch(url, { redirect: "manual", signal, cache: "no-store", headers: { "User-Agent": AGENT, Accept: accept } });
    const to = res.status >= 300 && res.status < 400 && res.headers.get("location");
    if (to) { url = new URL(to, url); await res.body?.cancel(); continue; }
    const parts: Uint8Array[] = [];
    let size = 0;
    if (res.ok && res.body) for await (const part of res.body as unknown as AsyncIterable<Uint8Array>) { parts.push(part); if ((size += part.length) >= max) break; }
    return { url: url.href, ok: res.ok, type: res.headers.get("content-type") ?? "", bytes: Buffer.concat(parts), whole: size < max };
  }
  throw new UserError("That link redirects too many times.");
}

/** Where a link ends up, and what the page says about itself. */
export async function lookAt(address: string) {
  const page = await get(address, "text/html", 512 * 1024);
  const html = page.type.includes("html") ? page.bytes.toString("utf8") : "";
  const meta = (name: string) => {
    for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
      const at = (k: string) => tag.match(new RegExp(`\\b${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
      const key = at("property") ?? at("name"), value = at("content");
      if ((key?.[1] ?? key?.[2])?.toLowerCase() === name && value) return plain(value[1] ?? value[2] ?? "");
    }
    return "";
  };
  const picture = meta("og:image") || meta("twitter:image");
  let image = "";
  try { image = picture ? new URL(picture, page.url).href : ""; } catch {}
  return { url: page.url, title: meta("og:title") || plain(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""), description: meta("og:description") || meta("description"), image: /^https?:/.test(image) ? image : "" };
}
export async function getPicture(address: string) {
  const file = await get(address, "image/*", 8 * 1024 * 1024);
  if (!file.ok || !file.whole || !file.type.startsWith("image/")) throw new UserError("The picture couldn't be loaded.");
  return file.bytes;
}
