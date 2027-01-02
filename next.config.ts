import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // The starter games are read from disk at request time, so they must ship with the functions.
  outputFileTracingIncludes: { "/**": ["./games/*.html"], "/guides/*/opengraph-image*": ["./node_modules/@expo-google-fonts/chakra-petch/600SemiBold/*.ttf"], "/blog/*/opengraph-image*": ["./node_modules/@expo-google-fonts/chakra-petch/600SemiBold/*.ttf"], "/games/*/opengraph-image*": ["./public/house/*/1.jpg", "./node_modules/@expo-google-fonts/chakra-petch/600SemiBold/*.ttf"], "/opengraph-image*": ["./node_modules/@expo-google-fonts/chakra-petch/600SemiBold/*.ttf"], "/badge/**": ["./node_modules/@expo-google-fonts/chakra-petch/600SemiBold/*.ttf"] },
  // Going back to a page within half a minute shows it at once. Saving something always loads it again.
  experimental: { staleTimes: { dynamic: 30 }, serverActions: { bodySizeLimit: "4.5mb" } },
  // Every vercel.app address leads to the real one. /publish and /mcp stay, so snippets copied earlier still work.
  async redirects() {
    if (process.env.VERCEL_ENV !== "production") return [];
    return [{ source: "/:path((?!publish$|publish/media$|publish/update$|publish/games$|mcp$|token$|register$|\\.well-known/).*)", has: [{ type: "host" as const, value: ".*\\.vercel\\.app" }], destination: "https://www.inserttoken.games/:path", permanent: true }];
  },
  async headers() {
    return [
      // The script that developers add to their own sites. Some sites only load files that are marked as meant for sharing between sites.
      { source: "/insert-token.js", headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }, { key: "Access-Control-Allow-Origin", value: "*" }] },
      {
        source: "/((?!g/).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        ],
      },
    ];
  },
};
export default config;
