import { Article, articleMeta } from "@/components/article";

type Props = { params: Promise<{ slug: string }> };
export const generateMetadata = async ({ params }: Props) => articleMeta("blog", (await params).slug);
export default async function Page({ params }: Props) {
  return <Article kind="blog" slug={(await params).slug} />;
}
