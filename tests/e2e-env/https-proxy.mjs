// Test-only HTTPS front for the E2E app (WebKit/Safari keeps `Secure` session cookies only on https).
// Self-signed certificate for localhost, generated on first use into tests/.e2e-state (git-ignored).
import { createServer } from "node:https";
import { request as httpRequest } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { APP_PORT, HTTPS_PORT, STATE_DIR } from "./config.mjs";

const key = `${STATE_DIR}/localhost-key.pem`;
const cert = `${STATE_DIR}/localhost-cert.pem`;
if (!existsSync(key) || !existsSync(cert)) {
  const r = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key, "-out", cert, "-days", "30", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"], { stdio: "inherit" });
  if (r.status !== 0) {
    console.error("[e2e-https] openssl is required to create the test certificate.");
    process.exit(1);
  }
}

const server = createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (req, res) => {
  const upstream = httpRequest(
    { host: "127.0.0.1", port: APP_PORT, method: req.method, path: req.url, headers: { ...req.headers, "x-forwarded-proto": "https", "x-forwarded-host": req.headers.host } },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.on("error", () => {
    res.writeHead(502);
    res.end("upstream unavailable");
  });
  req.pipe(upstream);
});
server.listen(HTTPS_PORT, () => console.log(`[e2e-https] https://localhost:${HTTPS_PORT} → http://localhost:${APP_PORT}`));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
process.on("SIGINT", () => server.close(() => process.exit(0)));
