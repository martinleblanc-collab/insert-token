import { allSkills, skillFile } from "@/lib/skills";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = (await allSkills()).find((x) => x.slug === slug && x.live);
  if (!s) return new Response("Not found", { status: 404 });
  return new Response(skillFile(s), { headers: { "Content-Type": "text/markdown; charset=utf-8", "X-Content-Type-Options": "nosniff", "Content-Disposition": 'attachment; filename="SKILL.md"' } });
}
