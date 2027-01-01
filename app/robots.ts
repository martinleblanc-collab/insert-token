import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/g/", "/authorize", "/admin", "/settings", "/messages", "/stats", "/games/*/stats", "/visit", "/auth/", "/email/", "/weekly/confirm", "/reset", "/welcome"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
