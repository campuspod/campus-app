import "server-only";
import { z } from "zod";
import { isReady } from "./readiness";

/**
 * Boundary to the external, isolated code runner. Code is NEVER executed in
 * this app. Without JUDGE_URL + JUDGE_TOKEN nothing is sent and callers must
 * show "not configured" — there are no fake verdicts.
 */
export const judgeReady = () => isReady("judge");

const TIMEOUT_MS = 20_000;

const responseSchema = z.object({
  verdict: z.enum(["accepted", "wrong_answer", "runtime_error", "time_limit", "compile_error"]),
  results: z.array(z.object({ ok: z.boolean(), actual: z.string().max(20000).optional() })),
  message: z.string().max(2000).optional(),
});

/**
 * @param {{language:string, code:string, tests:{input:string, expected:string}[], timeLimitMs:number}} job
 * @param {{fetchImpl?: typeof fetch, url?: string, token?: string, timeoutMs?: number}} [opts]
 * @returns {Promise<{verdict:string, results:{ok:boolean, actual?:string}[], message:string}>}
 */
export async function runOnJudge(job, opts = {}) {
  const url = opts.url ?? process.env.JUDGE_URL;
  const token = opts.token ?? process.env.JUDGE_TOKEN;
  const fetchImpl = opts.fetchImpl ?? fetch;
  if (!url || !token) return { verdict: "judge_error", results: [], message: "The code runner isn't configured." };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(job),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return { verdict: "judge_error", results: [], message: `The code runner returned ${res.status}. Try again shortly.` };
    const parsed = responseSchema.safeParse(await res.json());
    if (!parsed.success || parsed.data.results.length !== job.tests.length) {
      return { verdict: "judge_error", results: [], message: "The code runner sent an unexpected response." };
    }
    // Never trust a verdict that disagrees with the per-test results.
    const allOk = parsed.data.results.every((r) => r.ok);
    if (parsed.data.verdict === "accepted" && !allOk) return { verdict: "judge_error", results: [], message: "The code runner sent an inconsistent result." };
    return { verdict: parsed.data.verdict, results: parsed.data.results, message: parsed.data.message || "" };
  } catch (err) {
    const timedOut = err?.name === "AbortError";
    return { verdict: "judge_error", results: [], message: timedOut ? "The code runner timed out. Try again." : "Couldn't reach the code runner." };
  } finally {
    clearTimeout(timer);
  }
}
