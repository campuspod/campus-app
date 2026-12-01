/**
 * Sandboxed code-runner document (F11 Local practice).
 *
 * Embedded by /dsa/[id] as <iframe sandbox="allow-scripts"> (no allow-same-origin), so it
 * runs with an opaque origin: no Campus Pod cookies, storage or same-origin API access.
 * Its CSP is scoped to this route only: WebAssembly + eval for the runtimes, workers from
 * blob: URLs, and network limited to the static /runtimes files. Student code inherits it.
 */
export const dynamic = "force-dynamic";

export function GET(request) {
  const origin = new URL(request.url).origin;
  const rt = `${origin}/runtimes/`;
  const csp = [
    "default-src 'none'",
    `script-src ${rt} blob: 'unsafe-eval' 'wasm-unsafe-eval'`,
    "worker-src blob:",
    `connect-src ${rt}`,
    "style-src 'none'",
    "img-src 'none'",
    "font-src 'none'",
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "manifest-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    `frame-ancestors ${origin}`,
  ].join("; ");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Campus Pod code runner</title>
<meta name="robots" content="noindex">
<script src="${rt}runner/runner.js"></script>
</head><body></body></html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": csp,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), clipboard-read=(), clipboard-write=()",
    },
  });
}
