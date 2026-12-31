import { zipSync } from "fflate";
import { LIBRARY_SKILLS, SOURCES, type LibrarySkill } from "@/content/library";
import { allSkills, skillFile } from "@/lib/skills";

type Files = Record<string, Uint8Array>;
const raw = async (source: LibrarySkill["source"], path: string) => {
  const { repo, commit } = SOURCES[source];
  const res = await fetch(`https://raw.githubusercontent.com/${repo}/${commit}/${path}`, { cache: "force-cache" });
  if (!res.ok) throw new Error(`${repo}/${path}: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
};
async function pack(s: LibrarySkill): Promise<Files> {
  const list = [...s.files.map((f) => [`${s.slug}/${f}`, `${s.path}/${f}`]), ...SOURCES[s.source].legal.map((f) => [`${s.slug}/${f}`, f])];
  return Object.fromEntries(await Promise.all(list.map(async ([name, path]) => [name, await raw(s.source, path)] as const)));
}

/** A zip with the skill's folder. "all" gives every library skill in one zip. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const zip = (files: Files, name: string, cache: string) => new Response(zipSync(files) as BodyInit, {
    headers: { "Content-Type": "application/zip", "X-Content-Type-Options": "nosniff", "Content-Disposition": `attachment; filename="${name}.zip"`, "Cache-Control": cache },
  });
  // The versions are fixed, so a finished zip can stay in the cache until the next release.
  const fixed = "public, max-age=3600, s-maxage=31536000";
  const wanted = slug === "all" ? LIBRARY_SKILLS : LIBRARY_SKILLS.filter((s) => s.slug === slug);
  if (wanted.length) {
    try {
      return zip(Object.assign({}, ...(await Promise.all(wanted.map(pack)))), slug === "all" ? "insert-token-game-skills" : slug, fixed);
    } catch (e) {
      console.error("skill download", e);
      return new Response("We couldn't reach GitHub to fetch this skill. Try again in a moment.", { status: 502, headers: { "Cache-Control": "no-store" } });
    }
  }
  const own = (await allSkills()).find((s) => s.slug === slug && s.live);
  return own ? zip({ [`${slug}/SKILL.md`]: new TextEncoder().encode(skillFile(own)) }, slug, "no-store") : new Response("Not found", { status: 404 });
}
