export const SITE = {
  name: "Insert Token",
  tagline: "Play and share games made with AI",
  description:
    "Play free vibe coded games: browser games made with AI tools like Claude and ChatGPT. Rate and review them, publish your own, and learn how to make one.",
};

export const HOME_TITLE = `${SITE.name}: play free vibe coded games made with AI`;

export const GENRES = [
  "Arcade", "Puzzle", "Platformer", "Shooter", "Strategy", "Real-time strategy", "Racing",
  "Simulation", "Adventure", "Word", "Idle", "Tech demo", "Experimental",
] as const;
export const genreSlug = (g: string) => g.toLowerCase().replace(/[^a-z]+/g, "-");
export const genreHref = (g: string) => `/genres/${genreSlug(g)}`;
export type Genre = (typeof GENRES)[number];

export const TOOLS = [
  "Claude", "ChatGPT", "Gemini", "Cursor", "Lovable", "v0", "Bolt", "Replit", "Copilot", "Grok", "Other",
] as const;

/** Suggestions for the model field. Makers can type any other name, which then shows up as a suggestion too. */
export const MODELS = [
  "Claude Fable 5.2", "Claude Opus 5.6", "Claude Opus 5.5", "Claude Sonnet 5.6", "Claude Haiku 5.5",
  "GPT-6.3 Astra", "GPT-6.2 Astra", "GPT-6.2 Sol", "GPT-6.1 Terra", "GPT-6 Luna",
  "Gemini 4 Carbon", "Gemini 4 Neon", "Gemini Helium", "Gemini 4 Hydrogen",
  "Grok 4.7", "DeepSeek V4.1 Flash", "Kimi K3.1 Pro", "Qwen3.8 Max",
];

export const SORTS = { featured: "Featured", hot: "Trending", top: "Top rated", new: "Newest", played: "Most played", updated: "Recently updated" } as const;
export type Sort = keyof typeof SORTS;

/** Decides when a new game of the day starts. */
export const TIME_ZONE = "Europe/Copenhagen";

export const MAX_SHOTS = 6;
/** Suggestions for the services field. Developers can type any other name. */
export const SERVICES = ["Magnific", "Midjourney", "Epidemic Sound", "ElevenLabs", "Suno", "Meshy", "Runway"];
/** A game or a video. */
export const MAX_GAME_MB = 100, MAX_GAME = MAX_GAME_MB * 1024 * 1024;
export const MAX_IMAGE_MB = 20;
/** Not a limit for people: Vercel takes about this much in one request. What doesn't fit goes straight to storage. See lib/incoming.ts. */
export const ONE_REQUEST = 4e6;

export function siteUrl() {
  const host = process.env.SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) return "http://localhost:3000";
  return host.startsWith("http") ? host : `https://${host}`;
}

/** "today", "3 days ago", then a plain date. Days change at midnight in TIME_ZONE. */
export function ago(ts: number) {
  const day = (t: number) => Date.parse(new Date(t).toLocaleDateString("en-CA", { timeZone: TIME_ZONE })) / 864e5;
  const n = Math.round(day(Date.now()) - day(ts));
  if (n <= 0) return "today";
  if (n === 1) return "yesterday";
  if (n < 14) return `${n} days ago`;
  if (n < 60) return `${Math.floor(n / 7)} weeks ago`;
  return when(ts);
}

export function when(ts: number) {
  return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** The account of someone on X who hasn't claimed it yet. Usernames can't have a dash, so it never clashes with a member. */
export const claimHandle = (x: string) => `x-${x.toLowerCase()}`;
export const isUnclaimed = (handle: string) => handle.startsWith("x-");
export const hostOf = (url?: string) => { try { return new URL(url!).hostname.replace(/^www\./, ""); } catch { return ""; } };

/** Where a screenshot or gameplay video is. The starter games keep theirs in public/house, so those are already addresses. */
export const mediaUrl = (kind: "s" | "v", slug: string, id: string) => (id.startsWith("/") ? id : `/${kind}/${slug}/${id}`);

/** The same picture in several widths, for an <img>. `sizes` says how wide it's shown. On phones it says a bit less, because their screens are sharper than anyone can see. */
export const picture = (src: string, sizes: string) => ({ src: `${src}?w=960`, srcSet: [240, 480, 720, 960, 1440].map((w) => `${src}?w=${w} ${w}w`).join(", "), sizes });

/** Data for search engines, safe inside a <script>. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");
