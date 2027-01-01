// What happens inside a game: how long people play, how far they get and what breaks.
// Only counts per day. Nothing here says who played.
import "server-only";
import { today } from "./picks";
import { statsKey, type StatsDoc } from "./stats";
import { updateDoc } from "./store";

/** One message from a running game. `w` is the play time it reported before, so a session that goes on moves to a longer group. */
export type Report = { n: boolean; t: number; w: number; l?: number; s: string[]; e: string[] };
/** s: sessions, t: seconds, b: sessions of under 1, 1 to 5, 5 to 15 and over 15 minutes, l: sessions that loaded within 3 seconds and later, x: sessions with an error, ev: sessions that reached a step. */
export type Play = { s?: number; t?: number; b?: number[]; l?: number[]; x?: number; ev?: Record<string, number> };
/** The newest problems in a game. */
export type Problem = { n: number; at: number; v: number };
export const LENGTHS = ["Under 1 minute", "1 to 5 minutes", "5 to 15 minutes", "Over 15 minutes"] as const;
const WARN_AT = 3, STEPS = 40, PROBLEMS = 30, LONGEST = 6 * 3600;

const group = (t: number) => (t < 60 ? 0 : t < 300 ? 1 : t < 900 ? 2 : 3);
const num = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : 0);
const words = (v: unknown, many: number, long: number) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string").map((x: string) => x.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, long)).filter(Boolean))].slice(0, many) : []);
/** Everything from a game is untrusted, so only known fields in sane sizes get through. */
export function readReport(text: string): Report | null {
  try {
    const r = JSON.parse(text) as Record<string, unknown>;
    if (!r || typeof r !== "object") return null;
    const t = num(r.t, LONGEST);
    // Addresses and long numbers can hold something personal, and they'd make the same error look like many.
    const errors = words(r.e, 5, 200).map((e) => e.replace(/\b(https?|blob|data):[^\s)]+/g, "(address)").replace(/\S+@\S+\.\S+/g, "(email)").replace(/\d{5,}/g, "#"));
    return { n: r.n === 1, t, w: Math.min(t, num(r.w, LONGEST)), ...(typeof r.l === "number" ? { l: num(r.l, 6e5) } : {}), s: words(r.s, 30, 40), e: errors };
  } catch { return null; }
}

/** True when an error has now hit enough players to tell the developer. That happens once a day at most. */
export async function addReport(slug: string, version: number, r: Report, host?: string): Promise<boolean> {
  let warn = false;
  await updateDoc<StatsDoc>(statsKey(slug), (cur) => {
  const key = today(), d = cur?.days[key] ?? {}, now = Date.now();
  const b = [...(d.b ?? [0, 0, 0, 0])], l = [...(d.l ?? [0, 0])], ev = { ...d.ev };
  if (!r.n && b[group(r.w)] > 0) b[group(r.w)]--;
  if (r.n || b.reduce((n, x) => n + x, 0) < (d.s ?? 0)) b[group(r.t)]++;
  if (r.l !== undefined) l[r.l <= 3000 ? 0 : 1]++;
  for (const s of r.s) if (s in ev || Object.keys(ev).length < STEPS) ev[s] = (ev[s] ?? 0) + 1;
  const wrong = { ...cur?.wrong };
  for (const e of r.e) wrong[e] = { n: (wrong[e]?.v === version ? wrong[e].n : 0) + 1, at: now, v: version };
  warn = r.e.some((e) => wrong[e].n === WARN_AT) && now - (cur?.warned ?? 0) > 864e5;
  return {
    ...cur, ...(warn ? { warned: now } : {}), days: { ...cur?.days, [key]: { ...d, s: (d.s ?? 0) + (r.n ? 1 : 0), t: (d.t ?? 0) + r.t - r.w, b, l, x: (d.x ?? 0) + (r.e.length ? 1 : 0), ev } },
    wrong: Object.fromEntries(Object.entries(wrong).sort((a, z) => z[1].at - a[1].at).slice(0, PROBLEMS)), ...(host ? { heard: { host, at: now } } : {}),
  };
  });
  return warn;
}
