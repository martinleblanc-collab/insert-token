import type { Metadata } from "next";
import { SITE } from "./site";

/** What search engines and shared links show for a page. Every public page uses this, so none forgets its main address or its picture.
 *  Set `ownImage` where the folder has an opengraph-image file. Any `images` here, even undefined, would hide that file. */
export function pageMeta({ title, description, path, type = "website", ownImage, ...rest }: { title: string; description: string; path: string; type?: "website" | "article"; ownImage?: boolean } & Pick<Metadata, "robots" | "authors">): Metadata {
  return {
    title, description, alternates: { canonical: path },
    openGraph: { title, description, url: path, type, siteName: SITE.name, locale: "en_US", ...(ownImage ? {} : { images: ["/opengraph-image"] }) },
    ...rest,
  };
}
export const NOINDEX = { index: false, follow: true };
