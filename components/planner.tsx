"use client";
import { useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";
import * as staff from "@/app/staff-actions";
import { Field, Message, useForm } from "./form-kit";

type Kind = "day" | "month";
type Picked = Record<string, { slug: string; note: string }>;
type Option = { slug: string; title: string; maker: string };
const at = (key: string) => new Date(`${key.length === 7 ? `${key}-01` : key}T12:00:00Z`);
const say = (key: string, o: Intl.DateTimeFormatOptions) => at(key).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const long = (key: string) => say(key, key.length === 7 ? { month: "long", year: "numeric" } : { weekday: "long", day: "numeric", month: "long" });
const move = (key: string, n: number) => { const d = at(key); if (key.length === 7) d.setUTCMonth(d.getUTCMonth() + n); else d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, key.length); };

/** A calendar of the games of the day and month. Choose a day to see, change or remove its pick. `turns` are the featured games that fill empty days, starting today. */
export function Planner({ today, days, months, games, titles, turns }: { today: string; days: Picked; months: Picked; games: Option[]; titles: Record<string, string>; turns: string[] }) {
  let empty = today;
  while (days[empty]) empty = move(empty, 1);
  const now = today.slice(0, 7), first = [now, ...Object.keys(days).map((d) => d.slice(0, 7))].sort()[0];
  const [month, setMonth] = useState(empty.slice(0, 7)), [open, setOpen] = useState<{ kind: Kind; when: string }>({ kind: "day", when: empty });
  const name = (slug: string) => titles[slug] ?? "Deleted game";
  const turn = (d: string) => (turns.length ? turns[Math.round((at(d).getTime() - at(today).getTime()) / 864e5) % turns.length] : undefined);
  const start = `${month}-01`, blanks = (at(start).getUTCDay() + 6) % 7, last = Number(move(`${move(month, 1)}-01`, -1).slice(8));
  const cells = Array.from({ length: last }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const choose = (kind: Kind, when: string) => { setOpen({ kind, when }); setMonth(when.slice(0, 7)); };
  const on = (kind: Kind, when: string) => open.kind === kind && open.when === when;
  const left = cells.filter((d) => d >= today && !days[d]).length;
  return (
    <div className="plan">
      <div className="plan-month">
        <p className="plan-sum">{empty === today ? <><strong>Nothing is picked for today.</strong> {turn(today) ? `${name(turn(today)!)} is shown because it's featured.` : "Feature a game to fill empty days."}</> : <>Picked up to and including <strong>{say(move(empty, -1), { day: "numeric", month: "long" })}</strong>. Next empty day: <button type="button" className="link" onClick={() => choose("day", empty)}>{say(empty, { day: "numeric", month: "long" })}</button>.</>}</p>
        <div className="plan-top">
          <h3 aria-live="polite">{long(month)}</h3><span className="muted">{month >= now && (left ? `${left} empty ${left === 1 ? "day" : "days"}` : "Every day is picked")}</span>
          <button type="button" className="btn btn-secondary btn-sm" aria-label="Month before" disabled={month <= first} onClick={() => setMonth(move(month, -1))}><CaretLeft weight="bold" aria-hidden /></button>
          <button type="button" className="btn btn-secondary btn-sm" aria-label="Month after" onClick={() => setMonth(move(month, 1))}><CaretRight weight="bold" aria-hidden /></button>
        </div>
        <button type="button" className={`plan-big${months[month] ? " is-set" : ""}`} aria-pressed={on("month", month)} disabled={month < now} onClick={() => choose("month", month)}><span>Game of the month</span><b>{months[month] ? name(months[month].slug) : "Not picked"}</b></button>
        <div className="plan-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="plan-week" aria-hidden="true">{d}</span>)}
          {cells.map((d, i) => {
            const pick = days[d], auto = !pick && d >= today ? turn(d) : undefined;
            return <button key={d} type="button" className={`plan-day${pick ? " is-set" : ""}${d === today ? " is-today" : ""}`} style={i ? undefined : { gridColumnStart: blanks + 1 }} disabled={d < today} aria-pressed={on("day", d)} title={pick ? name(pick.slug) : undefined}
              aria-label={`${long(d)}${d === today ? ", today" : ""}: ${pick ? name(pick.slug) : d < today ? "nothing picked" : `empty${auto ? `, ${name(auto)} fills in` : ""}`}`} onClick={() => choose("day", d)}><i>{Number(d.slice(8))}</i><span>{pick ? name(pick.slug) : auto ? name(auto) : ""}</span></button>;
          })}
        </div>
        <p className="plan-key"><span><i className="is-set" />Picked by you</span><span><i />Empty{turns.length > 0 && ", so a featured game fills in"}</span></p>
      </div>
      <PickOne key={open.kind + open.when} {...open} pick={(open.kind === "day" ? days : months)[open.when]} games={games} name={name} days={days} />
    </div>
  );
}

function PickOne({ kind, when, pick, games, name, days }: { kind: Kind; when: string; pick?: { slug: string; note: string }; games: Option[]; name: (slug: string) => string; days: Picked }) {
  const { state, pending, onSubmit, error } = useForm(staff.savePick);
  // Shown after the title, so the same game isn't picked twice by accident.
  const used = (slug: string) => { const d = Object.keys(days).filter((k) => days[k].slug === slug && !(kind === "day" && k === when)).sort().at(-1); return d ? ` (also ${say(d, { day: "numeric", month: "short" })})` : ""; };
  return (
    <div className={kind === "month" ? "plan-form is-month" : "plan-form"}>
      <h3>{long(when)}</h3>
      <p className="muted">{pick ? <>Game of the {kind}: <strong>{name(pick.slug)}</strong></> : `No game of the ${kind} picked yet.`}</p>
      <form key={pick?.slug ?? ""} className="stack" onSubmit={onSubmit}>
        <input type="hidden" name="kind" value={kind} /><input type="hidden" name="when" value={when} />
        <Field label={pick ? "Change to" : "Game"}><select name="slug" required defaultValue={games.some((g) => g.slug === pick?.slug) ? pick!.slug : ""}><option value="" disabled>Choose one</option>{games.map((g) => <option key={g.slug} value={g.slug}>{g.title}{used(g.slug)}</option>)}</select></Field>
        <Field label="Why you picked it (optional)" hint="Shown next to the game."><input name="note" maxLength={160} defaultValue={pick?.note} /></Field>
        <Message error={error} ok={pick ? state.ok : undefined} />
        <button className="btn" disabled={pending}>{pick ? "Save changes" : "Save pick"}</button>
      </form>
      {pick && <form action={staff.removePick} className="small"><input type="hidden" name="kind" value={kind} /><input type="hidden" name="when" value={when} /><button className="link">Remove this pick</button></form>}
    </div>
  );
}
