import Link from "next/link";
import { pickLabel } from "@/lib/picks";
import { COUNTING_SINCE, RANGES, type GameStats } from "@/lib/stats";
import { Bars } from "./stats";

export const RangeLinks = ({ base, range }: { base: string; range: number }) => (
  <nav className="chips" aria-label="Period">{RANGES.map((r) => <Link key={r} href={`${base}?days=${r}`} aria-current={r === range ? "page" : undefined} scroll={false}>Last {r} days</Link>)}</nav>
);
export const Facts = ({ facts }: { facts: [string, number | string][] }) => (
  <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{typeof v === "number" ? v.toLocaleString("en-GB") : v}</dd></div>)}</dl>
);
export function Charts({ days }: { days: GameStats["days"] }) {
  return (
    <>
      <div className="two-charts">
        <Bars title="Page visits" unit={["visit", "visits"]} days={days.map((d) => ({ day: d.day, n: d.visits }))} />
        <Bars title="Plays" unit={["play", "plays"]} days={days.map((d) => ({ day: d.day, n: d.plays }))} />
      </div>
      {days[0].day < COUNTING_SINCE && <p className="hint">We started counting per day on {pickLabel(COUNTING_SINCE)}, so earlier days are empty.</p>}
    </>
  );
}
