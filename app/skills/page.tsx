import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple, Toolbox, UploadSimple } from "@phosphor-icons/react/dist/ssr";
import { LIBRARY, LIBRARY_SKILLS, SOURCES } from "@/content/library";
import { InstallSkill } from "@/components/install";
import { SkillArt } from "@/components/skill-art";
import { siteUrl } from "@/lib/site";
import { allSkills } from "@/lib/skills";

export const metadata: Metadata = { title: "Skills for making games", description: "Free skills that teach your AI how to make better games. Download them for Claude, ChatGPT, Codex, Cursor and other AI apps.", alternates: { canonical: "/skills" } };

function Card({ slug, title, summary, href, by }: { slug: string; title: string; summary: string; href: string; by: string }) {
  const away = href.startsWith("https:");
  return (
    <li id={slug}>
      <SkillArt slug={slug} />
      <div><h3>{away ? <a href={href} target="_blank" rel="noreferrer">{title}</a> : <Link href={href}>{title}</Link>}</h3><p>{summary}</p></div>
      <div className="skill-foot"><span>{by}</span><a className="btn btn-secondary btn-sm" href={`/skills/${slug}/download`} download aria-label={`Download ${title}`}><DownloadSimple weight="bold" aria-hidden />Download</a></div>
    </li>
  );
}

export default async function Skills() {
  const ours = (await allSkills()).filter((s) => s.live);
  return (
    <div className="wrap page skills-page">
      <h1>Skills for making games</h1>
      <p className="lead">A skill is a small folder of instructions that your AI reads before it starts on a task. It&apos;s like handing it a guide written by someone who has done it many times. They&apos;re all free.</p>
      <div className="skill-why">
        <div><h2>Without a skill</h2><p>“Make a platformer.” The jump feels floaty, some gaps can&apos;t be crossed, and you spend an hour explaining why.</p></div>
        <div><h2>With the Platformer skill</h2><p>“Make a platformer.” Your AI already knows how high a jump should be, how wide a gap can be and how to make a late press still count.</p></div>
      </div>
      <div className="row"><a className="btn" href="#install"><Toolbox weight="fill" aria-hidden />How to install a skill</a><a className="btn btn-secondary" href="/skills/all/download" download><DownloadSimple weight="bold" aria-hidden />Download all {LIBRARY_SKILLS.length}</a><Link className="btn btn-secondary" href="/skills/new"><UploadSimple weight="bold" aria-hidden />Share a skill</Link></div>
      {LIBRARY.map((g, i) => (
        <section key={g.title}><h2>{g.title}</h2><ul className="skill-grid">{g.skills.map((s) => {
          const { repo, commit, by, license } = SOURCES[s.source];
          return <Card key={s.slug} slug={s.slug} title={s.title} summary={s.summary} href={`https://github.com/${repo}/tree/${commit}/${s.path}`} by={`${by}, ${license}`} />;
        })}{i === 0 && ours.map((s) => <Card key={s.slug} slug={s.slug} title={s.title} summary={s.summary.split(". ")[0].replace(/\.?$/, ".")} href={`/skills/${s.slug}`} by={s.byName} />)}</ul></section>
      ))}
      <section id="install"><h2>How to install a skill</h2>
        <p>Pick a skill and the app you make games in. You only do this once per skill.</p>
        <InstallSkill origin={siteUrl()} skills={[...LIBRARY_SKILLS, ...ours].map(({ slug, title }) => ({ slug, title }))} />
      </section>
      <p className="muted">Skills with another author come straight from their GitHub projects, with their licences: {Object.values(SOURCES).map((s, i) => <span key={s.repo}>{i > 0 && ", "}<a href={`https://github.com/${s.repo}`} target="_blank" rel="noreferrer">{s.repo}</a></span>)}. We drew the pictures. Read a skill before you use it, because your AI will follow what it says.</p>
    </div>
  );
}
