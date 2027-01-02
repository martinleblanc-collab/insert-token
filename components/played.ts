// Tells every open tab of the site that this browser played a game.
type Played = { slug: string; /** The server knows about it too. */ saved: boolean };
const NAME = "played";

export function tellPlayed(slug: string, saved: boolean) {
  try { const c = new BroadcastChannel(NAME); c.postMessage({ slug, saved } satisfies Played); setTimeout(() => c.close(), 1000); } catch {}
}
export function onPlayed(fn: (p: Played) => void) {
  try { const c = new BroadcastChannel(NAME); c.onmessage = (e) => fn(e.data as Played); return () => c.close(); } catch { return () => {}; }
}
