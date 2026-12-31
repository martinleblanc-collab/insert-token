// The pictures shown when someone shares a link. 1200 x 630.
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { WORDMARK } from "@/components/logo";

export const OG_SIZE = { width: 1200, height: 630 };
const options = async () => ({ ...OG_SIZE, fonts: [{ name: "Chakra Petch", data: await fs.readFile(path.join(process.cwd(), "node_modules/@expo-google-fonts/chakra-petch/600SemiBold/ChakraPetch_600SemiBold.ttf")), weight: 600 as const, style: "normal" as const }] });
const Word = ({ width, color }: { width: number; color: string }) => <svg width={width} height={(width * 738) / 5482} viewBox="0 0 5482 738"><path fill={color} d={WORDMARK} /></svg>;

type Block = [string, number, number, number, number];
/** One square is 40 pixels: 30 wide, 16 high. */
const LEVEL: Block[] = [
  ["#7b52f8", 0, 11, 7, 3], ["#7b52f8", 2, 10, 4, 1], ["#7b52f8", 11, 10, 9, 4], ["#7b52f8", 13, 9, 5, 1],
  ["#270370", 0, 14, 30, 2], ["#270370", 19, 12, 11, 2], ["#270370", 25, 10, 5, 2], ["#a78bfa", 0, 13.5, 19, .5], ["#a78bfa", 19, 11.5, 6, .5], ["#a78bfa", 25, 9.5, 5, .5],
  ["#ff632d", 8, 11, 3, .5], ["#0e022c", 8, 11.5, 3, .5], ["#ff632d", 13, 10, 3, .5], ["#0e022c", 13, 10.5, 3, .5],
  ["#0e022c", 20.5, 9.5, 1.5, .5], ["#00f0f8", 20.5, 10, 1.5, 1], ["#0e022c", 21.5, 10, .5, .5], ["#0e022c", 20.5, 11, .5, .5], ["#0e022c", 21.5, 11, .5, .5],
  ["#0e022c", 27, 6.5, .5, 3], ["#f9e600", 25.5, 6.5, 1.5, 1],
];
const TOKENS = [[3.5, 12], [9, 9.5], [14, 8.5], [17, 12]];

export const siteImage = async (line: string) => new ImageResponse(
  <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#6d40f6", color: "#fcfaff", fontFamily: "Chakra Petch" }}>
    <svg width={1200} height={630} viewBox="0 .25 30 15.75" style={{ position: "absolute", left: 0, top: 0 }}>
      {LEVEL.map(([c, x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={c} />)}
      {TOKENS.map(([x, y], i) => <path key={i} d={`M${x} ${y}h.8l.4.4v.8h-.8l-.4-.4z`} fill="#f9e600" />)}
    </svg>
    <div style={{ display: "flex", flexDirection: "column", padding: "72px 72px 0", gap: 30 }}>
      <Word width={1056} color="#fcfaff" />
      <div style={{ fontSize: 46, lineHeight: 1.2 }}>{line}</div>
    </div>
  </div>, await options());

export const gameImage = async (game: { title: string; tagline: string; maker: string; genre: string }, picture: string) => new ImageResponse(
  <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0e022c", color: "#fcfaff", fontFamily: "Chakra Petch" }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={picture} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, objectFit: "cover", objectPosition: "50% 30%" }} />
    <svg width={1200} height={200} viewBox="0 0 1200 200" style={{ position: "absolute", left: 0, bottom: 0 }}><path fill="#0e022c" d="M0 0H1140L1200 60V200H0z" /></svg>
    <div style={{ position: "absolute", left: 0, bottom: 0, width: 1200, height: 200, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 56px" }}>
      <div style={{ display: "flex", flexDirection: "column", width: 760, gap: 6 }}>
        <div style={{ fontSize: game.title.length > 22 ? 46 : 62, lineHeight: 1.05 }}>{game.title}</div>
        <div style={{ fontSize: 26, color: "#cdbcff", lineHeight: 1.25 }}>{game.tagline}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 18 }}>
        <Word width={260} color="#fcfaff" />
        <div style={{ display: "flex", background: "#f9e600", color: "#0e022c", fontSize: 26, padding: "8px 20px" }}>Play it free</div>
      </div>
    </div>
  </div>, await options());

/** The banner a developer puts in a game that won. Shown at 280 x 72, drawn at twice that. */
export const awardImage = async (kind: "day" | "month", date: string) => new ImageResponse(
  <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", color: "#fcfaff", fontFamily: "Chakra Petch" }}>
    <svg width={560} height={144} viewBox="0 0 560 144" style={{ position: "absolute", left: 0, top: 0 }}>
      <path fill="#fcfaff" d="M0 0H530L560 30V144H30L0 114z" />
      <path fill="#0e022c" d="M4 4H528L556 32V140H32L4 112z" />
      <path fill="#f9e600" d="M4 4H124V140H32L4 112z" />
      <path fill="#0e022c" d="M40 32h48v8h12v28h-12v8h-8v8h-8v12h12v12H44V96h12V84h-8v-8h-8v-8H28V40h12zM36 48v12h4V48zM88 48v12h4V48z" />
    </svg>
    <div style={{ position: "absolute", left: 148, top: 0, height: 144, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14 }}>
      <div style={{ display: "flex", fontSize: 38, lineHeight: 1 }}>{`Game of the ${kind}`}</div>
      <div style={{ display: "flex", fontSize: 23, lineHeight: 1, color: "#cdbcff" }}>{date}</div>
      <Word width={168} color="#f9e600" />
    </div>
  </div>, { ...(await options()), width: 560, height: 144 });
