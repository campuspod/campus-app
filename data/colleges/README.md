# College data

The owner asked for real colleges from Delhi, Uttar Pradesh and Punjab to be added (decision of 2026-11-21). Nothing here is invented.

## Files
- `north-india.json`: the candidate list, with each institution's official name, website domain, state and region, plus the name keywords used for verification.
- `north-india.verified.json`: the output of `npm run colleges:verify`.
  - `passed`: colleges whose official website loaded **on that domain** and showed the institution's name.
  - The 13 colleges whose sites failed in Node (certificate chain, JS-rendered page or slow response) were re-checked in a real browser and marked `verifiedBy: "browser"`.
  - `failed`: not imported.

## Result (2026-11-21)
- **91 imported** as approved, with regions set:
  - Delhi: 26 (Delhi NCR)
  - UP: 15 (Delhi NCR) + 25 (North India)
  - Punjab: 25 (North India)
- **4 not imported**, because they couldn't be verified:
  - `dtu.ac.in` (bot challenge, not bypassed)
  - `hinducollege.ac.in` (502)
  - `iul.ac.in` (error page)
  - `rayatbahrauniversity.edu.in` (522)
- Two domains were corrected from redirects: BPIT → `bpitindia.ac.in`, GTBIT → `gtbit.ac.in`.

## Important
- Approving a college approves **its website domain** for student sign-up (exact match, for example `@iitd.ac.in`). Every student still verifies their own email with a code.
- If a college's students use a different email domain, a student can request it on `/register` and an admin approves it at `/admin/colleges`.
- This isn't every college in these states. It's the major universities and institutes verified on 2026-11-21. To add more, append rows to `north-india.json`, then run `npm run colleges:verify -- data/colleges/north-india.json` and `npm run colleges:import -- data/colleges/north-india.verified.json --apply`. The import skips anything already approved.
