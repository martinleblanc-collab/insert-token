import type { Game } from "@/lib/games";
import { mediaUrl, picture } from "@/lib/site";
import { SCENES } from "./scenes";

// background, main shape, accent. One quiet hue per cover.
const SETS: [string, string, string][] = [
  ["#e0d7fc", "#ae95f9", "#6d40f6"], ["#fdd2fd", "#fc88fe", "#fb28fe"], ["#fdded3", "#fea88b", "#ff632d"], ["#fcf8ca", "#fbf072", "#f9e600"], ["#cafafc", "#72f6fa", "#00f0f8"], ["#270370", "#4a1fc0", "#fb28fe"], ["#270370", "#6d40f6", "#00f0f8"], ["#0e022c", "#6d40f6", "#f9e600"],
];
const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const hexagon = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i - 30); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(" ");

/** Each genre has its own drawing. Covers carry no text: the title is always next to them. */
function Art({ genre, a, b, seed }: { genre: string; a: string; b: string; seed: number }) {
  const n = (i: number, m: number) => (Math.imul(seed ^ (i * 2654435761), 2246822519) >>> 9) % m;
  switch (genre) {
    case "Arcade":
      return <>{[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx={30 + i * 57} cy={290 - Math.abs(Math.sin(i * 0.9 + n(1, 3))) * 105} r={12 + i * 5} fill={i === 6 ? b : a} />)}</>;
    case "Puzzle":
      return <>{Array.from({ length: 21 }, (_, i) => <rect key={i} x={(i % 7) * 57 + 3} y={132 + Math.floor(i / 7) * 57} width={51} height={51} fill={n(i, 5) < 2 ? b : a} opacity={i < 7 && n(i + 9, 3) === 0 ? 0 : 1} />)}</>;
    case "Platformer":
      return <>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * 80} y={272 - i * 28} width={80} height={200} fill={a} />)}<rect x={250} y={118 + n(1, 10)} width={34} height={34} fill={b} transform="rotate(14 267 135)" /></>;
    case "Shooter":
      return <>{Array.from({ length: 9 }, (_, i) => <path key={i} d="M200 330 188 60 212 60Z" fill={i % 2 ? b : a} transform={`rotate(${(i - 4) * 23} 200 330)`} clipPath="inset(70px 0 0 0)" />)}<circle cx={200} cy={310} r={62} fill={a} /></>;
    case "Strategy": case "Real-time strategy":
      return <>{Array.from({ length: 21 }, (_, i) => { const r = Math.floor(i / 7); return <polygon key={i} points={hexagon((i % 7) * 66 + (r % 2) * 33, 175 + r * 57, 34)} fill={n(i, 6) === 0 ? b : a} />; })}</>;
    case "Racing":
      return <><path d="M170 130H230L420 300H-20Z" fill={a} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${200 - 2 - i * 3} ${142 + i * i * 12 + i * 8}h${4 + i * 6}l${1 + i} ${12 + i * 7}h-${6 + i * 8}z`} fill={b} />)}</>;
    case "Simulation":
      return <><circle cx={290} cy={190} r={58} fill={b} /><path d="M0 235C70 190 130 190 200 230S330 275 400 225V300H0Z" fill={a} /></>;
    case "Adventure":
      return <><circle cx={95} cy={165} r={30} fill={b} /><path d="M0 300 130 170 200 240 290 135 400 270V300Z" fill={a} /></>;
    case "Word":
      return <>{[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`translate(${20 + i * 74} ${200 + (n(i, 5) - 2) * 9}) rotate(${n(i + 4, 17) - 8} 32 32)`}><rect width={64} height={64} rx={6} fill={i === n(9, 5) ? b : a} /></g>)}</>;
    case "Idle":
      return <>{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 45} y={292 - i * i * 2.3} width={36} height={300} fill={i === 8 ? b : a} />)}</>;
    case "Tech demo":
      return <>{[0, 1, 2, 3].map((i) => <g key={i} fill="none" stroke={a} strokeWidth={5}><ellipse cx={200} cy={190} rx={80} ry={i * 26 + 2} /><ellipse cx={200} cy={190} rx={i * 26 + 2} ry={80} /></g>)}<circle cx={200 + (n(1, 2) ? 52 : -52)} cy={140 + n(2, 60)} r={15} fill={b} /></>;
    default:
      return <>{[5, 4, 3, 2, 1].map((i) => <circle key={i} cx={270 - i * n(1, 12)} cy={300 - i * 6} r={i * 33} fill={i % 2 ? a : b} />)}</>;
  }
}

export function Cover({ game, big, soon }: { game: Pick<Game, "slug" | "title" | "genre" | "cover" | "shots">; big?: boolean; soon?: boolean }) {
  const image = game.cover ? `/c/${game.slug}/${game.cover}` : game.shots?.length && !Object.hasOwn(SCENES, game.slug) ? mediaUrl("s", game.slug, game.shots[0]) : null;
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <div className={big ? "cover cover-big" : "cover"}><img {...picture(image, big ? "(max-width: 40rem) 66vw, (max-width: 56rem) 100vw, 45rem" : "(max-width: 40rem) 66vw, 20rem")} alt={big ? `${game.title}, a ${game.genre.toLowerCase()} game` : ""} loading={big || soon ? "eager" : "lazy"} fetchPriority={big ? "high" : undefined} decoding="async" /></div>;
  }
  if (Object.hasOwn(SCENES, game.slug)) return <div className={big ? "cover cover-big" : "cover"} aria-hidden="true"><svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice">{SCENES[game.slug]}</svg></div>;
  const seed = hash(game.slug);
  const [bg, a, b] = SETS[seed % SETS.length];
  return (
    <div className={big ? "cover cover-big" : "cover"} style={{ background: bg }} aria-hidden="true">
      <svg viewBox="0 75 400 225" preserveAspectRatio="xMidYMax slice"><Art genre={game.genre} a={a} b={b} seed={seed} /></svg>
    </div>
  );
}
