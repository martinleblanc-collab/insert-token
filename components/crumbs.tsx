import Link from "next/link";
import { jsonLd, siteUrl } from "@/lib/site";

/** Where this page belongs. Search engines read the same list. `quiet` only gives them the list, for pages that already show it. */
export function Crumbs({ items, here, quiet }: { items: [string, string][]; here: string; quiet?: boolean }) {
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [...items.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: siteUrl() + href })), { "@type": "ListItem", position: items.length + 1, name: here }] };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      {!quiet && <nav className="crumbs" aria-label="Breadcrumb"><ol>{items.map(([name, href]) => <li key={href}><Link href={href}>{name}</Link></li>)}</ol></nav>}
    </>
  );
}
