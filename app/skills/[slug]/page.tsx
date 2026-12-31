import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { notFound, redirect } from "next/navigation";
import { LIBRARY_SKILLS } from "@/content/library";
import { CopySkill } from "@/components/forms";
import { InstallSkill } from "@/components/install";
import { siteUrl, when } from "@/lib/site";
import { allSkills, skillFile } from "@/lib/skills";

type Props = { params: Promise<{ slug: string }> };
const load = async (props: Props) => { const { slug } = await props.params; return (await allSkills()).find((s) => s.slug === slug && s.live); };
export async function generateMetadata(props: Props): Promise<Metadata> {
  const s = await load(props);
  return s ? { title: `${s.title} skill`, description: s.summary, alternates: { canonical: `/skills/${s.slug}` } } : { title: "Skill not found" };
}

export default async function SkillPage(props: Props) {
  const s = await load(props);
  if (!s) {
    const { slug } = await props.params;
    if (LIBRARY_SKILLS.some((x) => x.slug === slug)) redirect(`/skills#${slug}`);
    notFound();
  }
  const file = skillFile(s);
  return (
    <div className="wrap page narrow">
      <h1>{s.title}</h1>
      <p className="lead">{s.summary}</p>
      <p className="muted">By {s.by === "house" ? s.byName : <Link href={`/u/${s.by}`}>{s.byName}</Link>}, {when(s.created)}</p>
      <div className="row"><a className="btn" href={`/skills/${s.slug}/download`} download><DownloadSimple weight="bold" aria-hidden />Download</a><CopySkill text={file} /></div>
      <section>
        <h2>How to use it</h2>
        <InstallSkill origin={siteUrl()} skills={[{ slug: s.slug, title: s.title }]} />
      </section>
      <section><h2>The skill</h2><pre className="code">{file}</pre></section>
      <p><Link href="/skills">See all skills</Link></p>
    </div>
  );
}
