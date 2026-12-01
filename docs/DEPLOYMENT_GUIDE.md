# Deployment guide

The operations runbook (first run, monthly rewards, moderation, backups, the judge contract) is [`LAUNCH.md`](LAUNCH.md). This guide covers getting a build running. For services, free tiers and current state, see [`EXTERNAL_SERVICES.md`](EXTERNAL_SERVICES.md).

## 1. Requirements
- **Node.js 20+** (tested on 22). `npm ci` installs the exact lockfile.
- **MongoDB replica set** (transactions are used). Atlas M0 or larger works. A standalone `mongod` doesn't.
- **A host that runs a long-lived Node process**: a VPS, Render, Railway, Fly.io, or a Windows machine as now. Serverless platforms work in principle, but Mongo connection reuse and the static `/runtimes` (Pyodide/TeaVM, about 30 MB) haven't been tested there.
- **A TLS-terminating proxy or platform** in front of it. Production cookies are `__Secure-` and HSTS is sent.

## 2. Environment
Copy `.env.example` to `.env.local`, or set real environment variables on the host. Server-only; never commit.

| Variable | Required? | Note |
|---|---|---|
| `MONGODB_URI`, `MONGODB_DB` | Yes, for anything beyond public pages | Use a DB user limited to this database. |
| `BETTER_AUTH_SECRET` | Yes | 32+ random bytes (`node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`). Rotating it signs everyone out. |
| `APP_URL` | Yes | Public origin, no trailing slash. Used for canonical URLs, the sitemap, auth `baseURL` and setup links. |
| `SMTP_URL`, `EMAIL_FROM` | Needed for student sign-up and password reset | e.g. `smtps://user:pass@smtp-relay.brevo.com:465` |
| `CLOUDINARY_URL` | Optional: profile photos and photo posts | **Build-time too**: the CSP `img-src` is computed when `next build` runs. |
| `JUDGE_URL`, `JUDGE_TOKEN` | Optional: ranked DSA Submit | Must be an isolated sandbox (LAUNCH.md §6). |
| `LEARNING_ANALYZER`, `RESUME_MAX_MB` | Optional | Defaults `builtin` and `5`. |
| `GOOGLE_*`, `GITHUB_*` | Not used | OAuth answers 503 by design. |
| `STORAGE_*` | Not implemented yet | Leave empty. |
| `NEXT_DIST_DIR` | Optional | Build output folder, default `.next`. Use a separate folder for verification builds while a server is running. |

## 3. Build and start
```powershell
npm ci
npm run build      # prebuild copies the pinned /runtimes files and verifies them
npm start          # next start, port 3000; use -p to change it
```
- **Never build into the `.next` folder of a running server.** The CSS hashes change and the live pages break. Either stop the server first, or build elsewhere (`$env:NEXT_DIST_DIR='.next-verify'; npx next build`) and switch over.
- **After any change to `CLOUDINARY_URL` or `APP_URL`**, rebuild and restart, because headers and metadata are computed at build time.

## 4. After each deploy
1. `npm run db:indexes`: idempotent; creates indexes only and writes no data.
2. `GET $APP_URL/api/health` returns 200 with `services.database: true`. Check that each optional service reports what you expect.
3. Load `/` and `/explore` once at desktop and phone width to warm the image cache.

## 5. First run
See LAUNCH.md §2. In order:
1. Owner setup (CLI).
2. Approve the first college (or import verified colleges).
3. Grant organizers and faculty.
4. Publish the CMS content.
5. Publish real quizzes and DSA problems.

Nothing is seeded.

## 6. Switching MongoDB clusters
1. The owner runs `mongodump --uri <old> --db campuspod`, then `mongorestore --uri <new> --nsInclude 'campuspod.*'`.
   - Restore into an **empty** database only.
   - Never use `--drop` against a database that has data.
2. Update `MONGODB_URI`, then run `npm run db:indexes`.
3. Restart.
4. Keep the old database untouched until the new one is verified.

## 7. Rollback
- Keep the previous build folder, or the previous release, so you can restart it.
- The app only adds indexes and fields; it doesn't migrate or delete data. Rolling back the code therefore needs no database step.
