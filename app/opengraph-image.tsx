import { OG_SIZE, siteImage } from "@/lib/og";
import { SITE } from "@/lib/site";

export const size = OG_SIZE, contentType = "image/png", alt = `${SITE.name}: ${SITE.tagline}`;
export default function Image() {
  return siteImage(SITE.tagline);
}
