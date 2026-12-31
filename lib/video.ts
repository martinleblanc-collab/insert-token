/** Turns a YouTube or Vimeo link into "youtube:ID" or "vimeo:ID". Null if it's something else. */
export function readVideo(link: string): string | null {
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`); } catch { return null; }
  const host = u.hostname.replace(/^(www|m)\./, "");
  const yt = host === "youtu.be" ? u.pathname.slice(1) : host === "youtube.com" ? u.searchParams.get("v") ?? /^\/(?:shorts|embed|live)\/([\w-]+)/.exec(u.pathname)?.[1] : null;
  if (yt && /^[\w-]{11}$/.test(yt)) return `youtube:${yt}`;
  const vimeo = /^(?:player\.)?vimeo\.com$/.test(host) ? /(\d{6,12})/.exec(u.pathname)?.[1] : null;
  return vimeo ? `vimeo:${vimeo}` : null;
}
export const linkOf = (v?: string) => { const [kind, id] = (v ?? "").split(":"); return !id ? "" : kind === "youtube" ? `https://youtu.be/${id}` : `https://vimeo.com/${id}`; };
export const embedOf = (v?: string) => { const [kind, id] = (v ?? "").split(":"); return !id ? undefined : kind === "youtube" ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`; };
