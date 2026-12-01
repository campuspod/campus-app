import path from "node:path";

const isProd = process.env.NODE_ENV === "production";

/**
 * F18: member photos are served from our own Cloudinary cloud only. The cloud
 * name (not a secret) is read from CLOUDINARY_URL at build time.
 */
function cloudinaryImgSource() {
  try {
    const url = new URL(String(process.env.CLOUDINARY_URL || "").trim());
    if (url.protocol === "cloudinary:" && /^[a-z0-9_-]+$/i.test(url.hostname)) return ` https://res.cloudinary.com/${url.hostname}/`;
  } catch {
    // Not configured: photos stay off and nothing external is allowed.
  }
  return "";
}

/**
 * Content-Security-Policy. Self-only: no third-party scripts, frames or
 * connections. 'unsafe-inline' for scripts is required by the App Router's
 * inline bootstrap without per-request nonces (nonces would make every page,
 * including the static landing page, dynamic). See docs/features/F14-launch/TRD.md.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${cloudinaryImgSource()}`,
  "font-src 'self'",
  `connect-src 'self'${isProd ? "" : " ws: wss:"}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  // HSTS only in production (served over HTTPS); harmless to omit locally.
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Isolated verification builds can use their own output folder so they never share
  // `.next` with a running server (see the F17 TRD). Defaults to `.next`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  devIndicators: false,
  poweredByHeader: false,
  // Résumé parsers run server-side only; load them from node_modules instead of bundling.
  serverExternalPackages: ["unpdf", "mammoth"],
  reactStrictMode: true,
  sassOptions: {
    loadPaths: [path.join(process.cwd(), "src/styles")],
  },
  // Static imports are content-hashed, so optimised variants can be cached for a long time.
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 2678400 },
  async headers() {
    return [
      // The code runner sets its own, stricter-but-different CSP (see src/app/code-runner/route.js);
      // it must be frameable by the app, so it is excluded from the app-wide headers.
      { source: "/:path((?!code-runner$).*)", headers: securityHeaders },
      // Static, version-pinned runtimes for the sandboxed runner. The sandbox has an opaque
      // ("null") origin, so module scripts and fetches from it need CORS.
      {
        source: "/runtimes/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
      // Runtime builds live under a version directory, so they never change in place.
      { source: "/runtimes/:rt(pyodide|teavm-javac)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
};

export default nextConfig;
