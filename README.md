# Campus Pod

College student platform: teams, hackathons, events, quizzes, company DSA practice, rankings and rewards.
Next.js App Router (JavaScript), SCSS, MongoDB (official driver), Better Auth.

## Run

```powershell
npm install
npm run build
npm start          # http://localhost:3000
npm run dev        # development
npm test           # isolated tests (throwaway in-memory MongoDB)
```

The site builds and runs with **no environment variables**. Public pages work. Anything that needs storage shows an "unavailable" message, and its API returns 503 until the services below are configured.

## Environment (`.env.local`, never committed — see `.env.example`)

| Variable | Needed for |
|---|---|
| `MONGODB_URI`, `MONGODB_DB` | All storage |
| `BETTER_AUTH_SECRET` | Sessions and code hashing (32+ random bytes) |
| `APP_URL` | Canonical URLs, sitemap, setup links (e.g. `https://campuspod.example`) |
| `SMTP_URL`, `EMAIL_FROM` | Registration and password-reset codes |
| `CLOUDINARY_URL` | Profile photos and photo posts (F18). Set it **before** `npm run build`: the CSP allows images from this one cloud only |
| `STORAGE_*` | Other file uploads (later feature) |
| `JUDGE_URL`, `JUDGE_TOKEN` | Isolated judge for DSA Submit (ranked). Not needed for Java/Python Local practice, which runs in the student's browser from `/runtimes` (`npm run runtimes:check` verifies the pinned files and runs before every build) |
| `LEARNING_ANALYZER` | Personalized Learning analyzer. Optional; `builtin` (default, only supported value, runs in-process with no external calls) |
| `RESUME_MAX_MB` | Résumé upload limit in MB. Optional; default 5, clamped to 1–10. Only extracted text is kept, never the file |

Each service has its own readiness check. Connecting MongoDB doesn't enable email, uploads or the code runner. Free tiers, what each service blocks, and the current state: [`docs/EXTERNAL_SERVICES.md`](docs/EXTERNAL_SERVICES.md). What's built vs missing: [`docs/FEATURE_STATUS.md`](docs/FEATURE_STATUS.md).

## Documentation

| Doc | What it covers |
|---|---|
| [Backend architecture](docs/BACKEND_ARCHITECTURE.md) | Layers, request pipeline, modules, roles |
| [API](docs/API_DOCUMENTATION.md) | Every route: guard, body, rate limit, errors |
| [Database schema](docs/DATABASE_SCHEMA.md) | Collections, shapes, indexes, delete policy |
| [Deployment guide](docs/DEPLOYMENT_GUIDE.md) | Build, env, after-deploy checks, cluster switch |
| [Security notes](docs/SECURITY_NOTES.md) | Controls in place, known gaps |
| [External services](docs/EXTERNAL_SERVICES.md) | SMTP, Cloudinary, judge: env vars, free tiers |
| [Launch runbook](docs/LAUNCH.md) | First run, monthly ops, moderation, backups |

## Company-tagged DSA problems

`npm run dsa:verify` checks the 150-problem set in `data/dsa/`. `npm run dsa:import -- --apply` publishes it once; it's idempotent and never edits existing problems. See `data/dsa/README.md`.

## First owner (operator only)

```powershell
npm run owner:setup -- --email you@yourdomain.com
```

On Windows PowerShell npm drops the `--email` flag; run `node --env-file-if-exists=.env.local scripts/owner-setup.mjs --email you@yourdomain.com` instead.

This prints a single-use link that's valid for 30 minutes. Open it yourself and set your name and password. It refuses to run if an owner already exists. It doesn't seed any colleges or other data.

## First college

The app ships with no colleges, so students can't register until one is approved:
1. A student (or you) submits the college on `/register` under "College not listed?" with its name, website and email domain.
2. An admin approves it at `/admin/colleges` (it also shows up under "Needs review" on `/admin`). Approval only allows that email domain to register. Each student still verifies their own email with a code.

## Running a hackathon

1. An admin makes someone an organizer at `/admin/roles`. They need an account first.
2. The organizer creates the hackathon at `/organizer/new` with its rounds and scoring criteria, then publishes it.
3. Team leads register their team from `/hackathons/[id]`, and the organizer approves them on the dashboard.
4. The organizer opens a round. Teams submit demo and deck links on `/hackathons/my`.
5. The organizer assigns judges by email, then closes the round and starts judging. Judges score at `/judge`.
6. Once every evaluation is in, the organizer publishes the round results. Teams see their scores, breakdown and feedback.

## Checks that need credentials

These have not been run yet: live registration, login and password reset (MongoDB + SMTP), and owner setup against a real database.

Project docs: `docs/INDEX.md` (work items, screenshot map), `docs/STATE.md`, and the operator runbook `docs/LAUNCH.md` (deploy, first run, monthly operations, backups). Ops scripts: `npm run db:indexes`, `npm run a11y`, and `GET /api/health`. Image credits: `public/images/CREDITS.md`.
