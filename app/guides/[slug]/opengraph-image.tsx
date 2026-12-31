import { OG_SIZE, siteImage } from "@/lib/og";
import { getPosts } from "@/lib/posts";
import { SITE } from "@/lib/site";

export const size = OG_SIZE, contentType = "image/png", alt = "The title of the article";
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return siteImage((await getPosts("guide")).find((p) => p.slug === slug)?.title ?? SITE.tagline);
}
