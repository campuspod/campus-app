// Operator tool: verify a college list by fetching each official website and
// checking that the page actually belongs to that institution.
// Usage: node scripts/verify-colleges.mjs data/colleges/north-india.json
// Writes <input>.verified.json with only the colleges that passed, plus evidence.
import { readFileSync, writeFileSync } from "node:fs";

const input = process.argv[2];
if (!input) {
  console.error("Usage: node scripts/verify-colleges.mjs <list.json>");
  process.exit(1);
}
const list = JSON.parse(readFileSync(input, "utf8"));
const UA = "Mozilla/5.0 (compatible; CampusPodCollegeVerifier/1.0)";

function textOf(html) {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").replace(/\s+/g, " ").trim();
  const og = html.match(/<meta[^>]+property=["']og:(?:site_name|title)["'][^>]+content=["']([^"']+)/i)?.[1] || "";
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .slice(0, 200_000);
  return { title, og, body };
}

async function fetchPage(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(url, { redirect: "follow", signal: ctrl.signal, headers: { "User-Agent": UA, Accept: "text/html" } });
    const html = res.ok ? (await res.text()).slice(0, 600_000) : "";
    return { ok: res.ok, status: res.status, url: res.url, html };
  } catch (err) {
    return { ok: false, status: 0, url, html: "", error: err?.cause?.code || err?.name || "error" };
  } finally {
    clearTimeout(t);
  }
}

async function verify(c) {
  const tries = [`https://www.${c.domain}`, `https://${c.domain}`, `http://www.${c.domain}`, `http://${c.domain}`];
  let last = null;
  for (const url of tries) {
    const page = await fetchPage(url);
    last = page;
    if (!page.ok || !page.html) continue;
    const host = new URL(page.url).hostname.toLowerCase();
    const sameDomain = host === c.domain || host.endsWith(`.${c.domain}`);
    const { title, og, body } = textOf(page.html);
    const hay = `${title} ${og}`.toLowerCase() + " " + body;
    const hit = c.match.find((m) => hay.includes(m.toLowerCase()));
    if (sameDomain && hit) {
      return { ...c, website: new URL(page.url).origin, verified: true, evidence: { title: title.slice(0, 140), matched: hit, finalUrl: page.url } };
    }
    last = { ...page, reason: !sameDomain ? `redirected to ${host}` : "name not found on page" };
  }
  return { ...c, verified: false, reason: last?.reason || `unreachable (${last?.error || last?.status})` };
}

const results = [];
const queue = [...list];
async function worker() {
  while (queue.length) {
    const c = queue.shift();
    const r = await verify(c);
    results.push(r);
    console.log(`${r.verified ? "PASS" : "FAIL"}  ${c.domain.padEnd(28)} ${r.verified ? r.evidence.title.slice(0, 70) : r.reason}`);
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

const order = new Map(list.map((c, i) => [c.domain, i]));
results.sort((a, b) => order.get(a.domain) - order.get(b.domain));
const passed = results.filter((r) => r.verified).map(({ match, verified, ...rest }) => ({ ...rest, verifiedAt: new Date().toISOString() }));
const failed = results.filter((r) => !r.verified).map((r) => ({ name: r.name, domain: r.domain, reason: r.reason }));
const out = input.replace(/\.json$/, ".verified.json");
writeFileSync(out, JSON.stringify({ verifiedAt: new Date().toISOString(), method: "Fetched the official website; required the final host to be the college domain and the institution name on the page.", passed, failed }, null, 2) + "\n");
console.log(`\n${passed.length} verified, ${failed.length} not verified → ${out}`);
