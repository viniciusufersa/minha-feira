import withSerwistInit from "@serwist/next";
import { readdirSync } from "node:fs";
const revision = Date.now().toString();
const urls = [
  "/",
  "/manifest.webmanifest",
  ...readdirSync("public")
    .filter((f) => f.endsWith(".png"))
    .map((f) => "/" + f),
];
const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  register: false,
  disable: process.env.NODE_ENV !== "production",
  additionalPrecacheEntries: urls.map((url) => ({ url, revision })),
});
export default withSerwist({
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; connect-src 'self'" +
              (process.env.NODE_ENV === "development" ? " ws: wss:" : ""),
          },
        ],
      },
    ];
  },
});
