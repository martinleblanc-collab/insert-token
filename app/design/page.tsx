import type { Metadata } from "next";
import { Developer, GameCard, Verdict } from "@/components/bits";
import { Field } from "@/components/forms";
import { publicGames } from "@/lib/games";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const COLORS = [["bg", "Background"], ["ink", "Text and main button"], ["soft", "Secondary text"], ["surface", "Panels"], ["surface-2", "Hover and badges"], ["line", "Row lines"], ["edge", "Outlines"], ["field", "Field borders"], ["bad", "Danger"], ["main", "Main button, your AI, where you are"], ["flame", "Ratings"], ["lemon", "Game of the day"], ["magenta", "Game of the month, anything new"], ["cyan", "The developer"], ["link", "Links when you point at them"]];
const TYPE = [["title", "Page title"], ["heading", "Section heading"], ["body", "Everything you read"], ["small", "Dates, counts and hints"]];
const SPACE = [["s1", "Title and its text"], ["s2", "Inside a part"], ["s3", "Related parts"], ["s4", "Groups in a form"], ["s5", "Groups on a page"], ["s6", "Columns"], ["s7", "Sections"], ["s8", "Front page sections"]];

export default async function Design() {
  const games = (await publicGames()).slice(0, 4);
  return (
    <div className="wrap page">
      <h1>Design system</h1>
      <p className="lead">Every part of the site, drawn with the same styles the site uses. The rules are in DESIGN.md.</p>
      <section>
        <h2>Buttons</h2>
        <p className="muted">One main button per view. Use an outlined button for everything else, and a link when it only takes you somewhere.</p>
        <div className="scroll"><table>
          <thead><tr><th>Kind</th><th>Small</th><th>Medium</th><th>Large</th><th>Off</th></tr></thead>
          <tbody>{[["Main", ""], ["Outlined", "btn-secondary"], ["Danger", "btn-danger"]].map(([name, c]) => (
            <tr key={name}><td>{name}</td><td><button className={`btn ${c} btn-sm`}>Save</button></td><td><button className={`btn ${c}`}>Save</button></td><td><button className={`btn ${c} btn-lg`}>Save</button></td><td><button className={`btn ${c}`} disabled>Saving</button></td></tr>
          ))}</tbody>
        </table></div>
        <p><button className="link">Text button</button></p>
      </section>
      <section><h2>Color</h2><p className="muted">Off-white and charcoal, never pure. Four colors mark details, one job each. Buttons stay charcoal.</p><div className="swatches">{COLORS.map(([v, use]) => <div key={v}><span style={{ background: `var(--${v})` }} /><h3>{use}</h3><p className="small">--{v}</p></div>)}</div></section>
      <section><h2>Type</h2><ul className="scale">{TYPE.map(([v, use]) => <li key={v}><span className="small">{v}</span><span className="clip" style={{ fontFamily: ["title", "heading"].includes(v) ? "var(--display)" : undefined, fontSize: `var(--t-${v})`, lineHeight: 1.2, color: "var(--ink)", fontWeight: ["body", "small"].includes(v) ? 400 : 600, letterSpacing: ["body", "small"].includes(v) ? 0 : "-.035em" }}>{use}</span></li>)}</ul></section>
      <section><h2>Space</h2><ul className="scale">{SPACE.map(([v, use]) => <li key={v}><span className="small">{use}</span><i style={{ width: `var(--${v})` }} /></li>)}</ul></section>
      <section className="narrow">
        <h2>Fields</h2>
        <Field label="Title" hint="A hint explains what's needed."><input placeholder="Pancake Tower" /></Field>
        <Field label="Genre"><select><option>Arcade</option><option>Puzzle</option></select></Field>
        <Field label="Review"><textarea rows={3} /></Field>
        <label className="check"><input type="checkbox" defaultChecked /> <span>It works on phones</span></label>
      </section>
      <section>
        <h2>Small parts</h2>
        <div className="chips"><a href="#parts" aria-current="true">Chosen</a><a href="#parts">Arcade</a><a href="#parts">Puzzle</a></div>
        <p id="parts"><span className="badge">Badge</span> <Developer /> <Verdict rating={5} /> <Verdict rating={2} /></p>
        <p className="note">A note.</p><p className="note note-good">Something worked.</p><p className="note note-bad">Something needs fixing.</p>
      </section>
      <section><h2>Game cards</h2><div className="grid">{games.map((g) => <GameCard key={g.slug} game={g} />)}</div></section>
    </div>
  );
}
