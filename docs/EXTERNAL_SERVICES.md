# External services

Each service is independent. `src/lib/server/readiness.js` checks each one on its own, and `/api/health` reports them. When a service is missing, its feature shows an explicit unavailable state and its API answers `503 service_unavailable`. Nothing falls back to fakes.
Values live only in `.env.local`, which git ignores. `.env.example` lists the names with no values.

| Service | Why | Env vars | Free tier | Runs without it? | Blocked without it | State (2026-11-30) |
|---|---|---|---|---|---|---|
| **MongoDB Atlas** | All storage, sessions, rate limits | `MONGODB_URI`, `MONGODB_DB` | M0 cluster, 512 MB | Public pages only; everything else is "unavailable" | Everything signed-in | **Set**, but the owner must decide which cluster (see below) |
| **Better Auth** (in-process library, no vendor) | Sessions, password hashing, code hashing | `BETTER_AUTH_SECRET` (32+ random bytes), `APP_URL` | Free (open source) | No sign-in | All accounts | **Set** |
| **SMTP email** (Brevo, Resend SMTP, Amazon SES, Gmail SMTP with an app password, Zoho…) | Registration codes, password reset | `SMTP_URL` (e.g. `smtps://user:pass@host:465`), `EMAIL_FROM` | Brevo 300/day; Resend 3,000/month (100/day); SES about $0.10 per 1,000 | Yes, but no new students can register and no one can reset a password | F01 registration, then every multi-student flow (teams, hackathons, messages, rankings) live | **Empty, top blocker** |
| **Object storage** (S3-compatible: Cloudflare R2, Backblaze B2, AWS S3) **or Cloudinary** | Avatars, feed photos, hackathon file submissions, student ID cards | Today's code: `STORAGE_BUCKET`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`. Cloudinary option: `CLOUDINARY_URL` | R2 10 GB free; Cloudinary 25 credits/month | Yes; upload controls are shown disabled | F04 photos, F08 photo posts, F05 file submissions, ID-card verification | **Cloudinary: in use for images (F18).** `CLOUDINARY_URL` in `.env.local` turns on profile photos and photo posts (`readiness.images`). The CSP reads the cloud name at **build** time, so rebuild after setting it. `STORAGE_*` is still unimplemented for the other files (résumé, project and deck files, ID cards). |
| **Code judge** (self-hosted Judge0 CE or a compatible sandbox on a separate VM) | Ranked DSA **Submit** verdicts | `JUDGE_URL`, `JUDGE_TOKEN` | Judge0 CE is free and self-hosted (needs a small VM, about 2 GB RAM). The RapidAPI Judge0 free plan is small. | Yes; Local practice runs in the browser | F11 ranked Submit, Proctored Mode live | **Empty** |
| **Google / GitHub OAuth** | Optional sign-in (currently always 503 by design) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Free | Yes | Nothing. College email is the identity proof. | Not set; not recommended |
| **Résumé analyzer** | F15 Learning | `LEARNING_ANALYZER` (only `builtin`), `RESUME_MAX_MB` | Built-in, no external API | Yes | — | Default |

## The two MongoDB clusters

- `.env.local` `MONGODB_URI` (active, used by the running `next start`) points at host `pdc-database.blxxrqd.mongodb.net`. That's a cluster shared with another project, whose connection string names `pixie_crm`. `MONGODB_DB=campuspod` keeps the data in its own database.
- `credentials.txt` has a dedicated cluster `campuspod.0odjxvy.mongodb.net`. It's staged in `.env.local` as `MONGODB_URI_CAMPUSPOD_CLUSTER` and **isn't used**.
- Switching means a new, empty database: accounts, colleges and imported DSA problems wouldn't come along. Copying the data would take a `mongodump`/`mongorestore` of the `campuspod` database, run by the owner (nothing here deletes the old one). After that, run `npm run db:indexes`, swap `MONGODB_URI`, and restart `next start`. **Owner decision; not done.**

## Credentials hygiene (done 2026-11-30)

- `credentials.txt` (and `credential.txt`) are now in `.gitignore`. Nothing has ever been committed: the repo has no commits.
- Its values were copied into `.env.local`: `CLOUDINARY_URL` and `MONGODB_URI_CAMPUSPOD_CLUSTER`. No value was written to any tracked file.
- **Owner to do**: delete `credentials.txt`. Rotate the Atlas password for the `campuspod` cluster user and the Cloudinary API secret, because they sat in plain text (and the DB password appeared once in a tool output during this audit).
