"""Builds the Campus Pod test report workbook from real result files (F22).

Usage: python scripts/test-report-xlsx.py <playwright-results.json> <vitest-results.json> <out.xlsx>
Every row comes from an executed test; the Summary sheet counts them with formulas.
"""
import json
import sys
from datetime import datetime

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo

PW, VT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]

FONT = "Arial"
HEAD_FILL = PatternFill("solid", fgColor="1F2937")
HEAD_FONT = Font(name=FONT, bold=True, color="FFFFFF", size=10)
BODY = Font(name=FONT, size=10)
BOLD = Font(name=FONT, size=10, bold=True)
TITLE = Font(name=FONT, size=14, bold=True)
STATUS_FILL = {
    "Passed": PatternFill("solid", fgColor="DCFCE7"),
    "Failed": PatternFill("solid", fgColor="FEE2E2"),
    "Did not run": PatternFill("solid", fgColor="FEF3C7"),
    "Skipped": PatternFill("solid", fgColor="E5E7EB"),
    "Blocked": PatternFill("solid", fgColor="FEF3C7"),
    "Fixed": PatternFill("solid", fgColor="DCFCE7"),
    "Open – owner decision": PatternFill("solid", fgColor="FEF3C7"),
}
thin = Side(style="thin", color="D1D5DB")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)

VIEWPORTS = {
    "setup": "1280×800",
    "chromium": "1280×800",
    "firefox": "1280×800",
    "webkit": "1280×800",
    "mobile-chrome": "412×839 (Pixel 7, emulated)",
    "mobile-safari": "390×664 (iPhone 14, emulated)",
}
BROWSER = {
    "setup": "Chromium (setup)",
    "chromium": "Chromium",
    "firefox": "Firefox",
    "webkit": "WebKit (Safari engine)",
    "mobile-chrome": "Mobile Chrome (emulated)",
    "mobile-safari": "Mobile Safari (emulated)",
}
AREA = {
    "00-empty-database": "No-mock data / empty states",
    "admin": "Admin, CMS, feature flags, audit log",
    "auth": "Authentication",
    "community": "Community feed + moderation",
    "dsa": "Company DSA",
    "events": "Events",
    "hackathons": "Hackathons + judging",
    "learning-rewards": "Learning, rewards, profile, notifications, messages",
    "quizzes": "Quizzes + rankings",
    "routes": "Route access matrix",
    "teams": "Teams",
    "security": "Security",
    "consistency": "UI consistency, themes, responsive",
    "accessibility": "Accessibility (axe WCAG A/AA)",
    "auth.setup": "Environment + sign-in setup",
    "zz-mvp-kit": "MVP Kit: skills, revision, plan, opportunities, interview, placement, your data, invites",
    "theme-audit": "Light / dark theme audit (every page)",
}


def area_of(file):
    base = file.replace("\\", "/").split("/")[-1].replace(".spec.js", "").replace(".setup.js", ".setup")
    return AREA.get(base, base)


def first_line(msg):
    if not msg:
        return ""
    import re

    clean = re.sub(r"\x1b\[[0-9;]*m", "", msg)
    lines = [l.strip() for l in clean.splitlines() if l.strip()]
    return " | ".join(lines[:3])[:400]


def theme_of(title):
    if "(dark)" in title:
        return "Dark"
    if "(light)" in title:
        return "Light"
    if "light and dark" in title.lower() or "themes keep" in title.lower():
        return "Light + Dark"
    return "Default (system / saved)"


def viewport_of(title, project):
    import re

    m = re.search(r"(\d{3,4})x(\d{3,4})", title)
    if m:
        return f"{m.group(1)}×{m.group(2)}"
    if "touch targets" in title:
        return "390×844"
    return VIEWPORTS.get(project, "")


# ---------- collect Playwright rows ----------
pw = json.load(open(PW, encoding="utf-8"))
rows = []


def walk(suite, titles):
    t = titles + ([suite["title"]] if suite.get("title") and not suite["title"].endswith(".js") else [])
    for s in suite.get("suites", []) or []:
        walk(s, t)
    for spec in suite.get("specs", []) or []:
        for test in spec["tests"]:
            project = test.get("projectName", "")
            results = test.get("results") or []
            last = results[-1] if results else None
            if not last:
                status = "Did not run"
            elif last["status"] == "passed":
                status = "Passed"
            elif last["status"] == "skipped":
                status = "Did not run" if test.get("status") == "skipped" else "Skipped"
            else:
                status = "Failed"
            title = " › ".join(t + [spec["title"]])
            err = first_line((last or {}).get("error", {}).get("message", "")) if status == "Failed" else ""
            evidence = ""
            for a in (last or {}).get("attachments", []):
                if a.get("path"):
                    evidence = a["path"].replace("\\", "/").split("CampusPod/")[-1]
                    break
            rows.append(
                {
                    "layer": "E2E (Playwright)",
                    "area": area_of(spec["file"]),
                    "file": "tests/e2e/" + spec["file"].replace("\\", "/"),
                    "title": title,
                    "browser": BROWSER.get(project, project),
                    "viewport": viewport_of(title, project),
                    "theme": theme_of(title),
                    "status": status,
                    "duration": round((last or {}).get("duration", 0) / 1000, 2),
                    "error": err,
                    "evidence": evidence,
                }
            )


for s in pw["suites"]:
    walk(s, [])

# ---------- collect Vitest rows ----------
vt = json.load(open(VT, encoding="utf-8"))
for f in vt["testResults"]:
    file = f["name"].replace("\\", "/").split("CampusPod/")[-1]
    for a in f["assertionResults"]:
        st = {"passed": "Passed", "failed": "Failed", "skipped": "Skipped", "pending": "Skipped", "todo": "Skipped"}.get(a["status"], a["status"])
        rows.append(
            {
                "layer": "Unit/integration (Vitest)",
                "area": file.split("/")[-1].replace(".test.js", ""),
                "file": file,
                "title": " › ".join(a.get("ancestorTitles", []) + [a["title"]]),
                "browser": "Node (in-memory MongoDB)",
                "viewport": "n/a",
                "theme": "n/a",
                "status": st,
                "duration": round((a.get("duration") or 0) / 1000, 3),
                "error": first_line(" ".join(a.get("failureMessages") or [])),
                "evidence": "",
            }
        )

# ---------- bugs ----------
BUGS = [
    ("BUG-E2E-UI-01", "Medium", "Landing page", "PublicHeader / PublicChrome.module.scss", "At 320 px the landing header was 26 px wider than the screen (horizontal scroll).", "Theme switch + Log In + Get Started didn't fit below 360 px.", "Hide the theme switch below 360 px (the theme still follows the saved choice or the system).", "Fixed", "ui/consistency.spec.js › responsive 320×568", "src/components/layout/PublicChrome.module.scss"),
    ("BUG-E2E-UI-02", "Medium", "Public inner pages (/explore, /login…)", "Public footer", "At 320 px the footer links ran 18 px past the screen.", "Footer bar and nav never wrapped.", "Let the footer bar and nav wrap.", "Fixed", "ui/consistency.spec.js › responsive 320×568", "src/components/layout/PublicChrome.module.scss"),
    ("BUG-E2E-UI-03", "Medium", "/teams (Find a Team)", "teams.module.scss .page grid", "At 320 px the Find-a-Team page was 31 px wider than the screen.", "The page grid's implicit auto column took the widest child's min-content width (336 px).", "One shrinkable column: grid-template-columns: minmax(0, 1fr).", "Fixed", "ui/consistency.spec.js › responsive 320×568 (now checks every page softly)", "src/components/teams/teams.module.scss"),
    ("BUG-E2E-A11Y-01", "Medium", "Every member page", "AccountMenu summary", "Account menu's accessible name (aria-label) didn't contain its visible text (WCAG 2.5.3).", "aria-label on <summary> overrode the visible initials.", "Name it with visually-hidden text instead of aria-label.", "Fixed", "ui/accessibility.spec.js (all member pages)", "src/components/app/AccountMenu.jsx"),
    ("BUG-E2E-A11Y-02", "Low", "/teams", "TeamCard member faces", "aria-label on a plain <div> (aria-prohibited-attr).", "No role on the labelled element.", "Add role=\"img\".", "Fixed", "ui/accessibility.spec.js › /teams", "src/components/teams/TeamCard.jsx"),
    ("BUG-E2E-A11Y-03", "Medium", "/notifications, /profile/setup (dark theme)", "Avatar", "Avatar initials at ~1.8:1 contrast when the saved theme is dark on pages that stay light.", "Dark avatar colours applied on every page, not only on dark (themed) pages.", "Scope dark avatar colours to themed pages.", "Fixed", "ui/accessibility.spec.js (dark)", "src/components/app/Avatar.module.scss"),
    ("BUG-E2E-A11Y-04", "Low", "/ and /login (light)", "Landing accent + auth 'Grow' heading", "Large orange text at 2.8–2.95:1 (needs 3:1).", "Accent shade slightly too light on cream.", "Nearest passing shade of the same orange (#e66500 / #ed6300).", "Fixed", "ui/accessibility.spec.js › / and /login", "landing.module.scss, auth-layout.module.scss"),
    ("BUG-E2E-A11Y-05", "Low", "/register (light)", "Register kicker + 'detected' labels", "Small orange text at 3.0–4.24:1 (needs 4.5:1).", "Small text used the decorative accent.", "Use the text accent #be4706 (4.63:1).", "Fixed", "ui/accessibility.spec.js › /register", "src/components/auth/register.module.scss"),
    ("BUG-E2E-A11Y-06", "Medium", "Landing, header, Explore", "Get Started / Practice / Join CTAs, active app-preview item", "White text on brand orange #fd7300 was 2.75:1 (needs 4.5:1).", "Brand CTA colour pairing.", "Owner chose option B (2026-12-01): CTA backgrounds now #c84b06 with white text = 4.70:1, hover #b34305; #fd7300 kept for decoration.", "Fixed", "ui/accessibility.spec.js › / (light, dark)", "src/components/layout/PublicChrome.module.scss, src/components/landing/landing.module.scss, src/app/(public)/explore/explore.module.scss"),
    ("BUG-E2E-RANK-01", "High", "Admin › Monthly rewards", "rankings.publishStandings", "An admin could freeze the RUNNING month's standings; the real month-end standings could then never be published (409).", "Only future months were refused.", "Refuse the current month (422 month_not_over).", "Fixed", "tests/rankings.test.js + e2e learning-rewards.spec.js", "src/lib/server/rankings.js"),
    ("BUG-E2E-API-01", "Low", "Company DSA Run/Submit", "dsa.js / memberPost", "Without the judge, the 503 had no `service` field, unlike every other 503.", "memberPost dropped extra error fields.", "dsa error carries service:'judge'; memberPost passes it through.", "Fixed", "e2e dsa.spec.js", "src/lib/server/dsa.js, src/lib/server/member.js"),
    ("BUG-2026-12-01-THEME-01", "Medium", "/home (dark)", "Create post › Code › language dropdown", "Owner report: the language dropdown showed a white field and a white option list with faint text in dark theme.", "Home (data-home) didn't get the shared dark control rules or color-scheme: dark; and the global .input:read-only rule matches <select>, painting it light.", "Home shares the themed control rules + color-scheme: dark; option colours follow the theme; :read-only fill no longer applies to <select>.", "Fixed", "ui/theme-audit.spec.js (light form fields in dark theme)", "src/app/globals.scss, src/components/auth/auth.module.scss"),
    ("BUG-2026-12-01-UI-02", "Low", "Every dropdown (35 selects)", "select.input", "Owner report: the native arrow sat flush against the right edge and looked different in each browser.", "Browser-default select arrow.", "One custom chevron, inset 14px and centred, 42px reserved so text never runs under it; colour follows light/dark.", "Fixed", "Visual check on the live build (dark + light)", "src/app/globals.scss"),
    ("BUG-2026-12-01-A11Y-07", "Low", "/register (light)", "Hero accent word", "Large emerald text at 2.99:1 (needs 3:1) after the colour change.", "Decorative accent used for heading text.", "Use the text accent (#0e7d58, 4.6:1).", "Fixed", "ui/accessibility.spec.js › /register", "src/components/auth/register.module.scss"),
    ("BUG-2026-12-01-A11Y-08", "Low", "/opportunities (light + dark)", "Eligibility badge (F26)", "'Eligible' badge text at 4.28:1 (light) and 3.09:1 (dark); needs 4.5:1.", "Badge colours had no dark override and a light green that was slightly too light.", "#166534 on the light tint; #86efac on a dark tint; same for 'Not eligible' and the check marks.", "Fixed", "ui/accessibility.spec.js › /opportunities", "src/components/opportunities/opportunities.module.scss"),
    ("BUG-2026-12-01-THEME-03", "Medium", "/register, /forgot-password (dark)", "Email-code boxes (and any disabled/read-only auth field)", "The 6 code boxes stayed white in dark theme.", "Disabled inputs match :read-only, and the global .input:read-only fill out-ranked the auth pages' dark input styles.", "The global read-only fill now uses :where() (no extra specificity), so page styles win; code boxes use the auth input colours.", "Fixed", "ui/theme-audit.spec.js › /register", "src/app/globals.scss, src/components/auth/auth.module.scss"),
    ("BUG-2026-12-01-THEME-02", "Low", "/settings/data", "App header", "Your data page supports dark theme but had no light/dark switch.", "Route missing from the header's themed-route list.", "Added /settings/data to THEMED_ROUTES.", "Fixed", "ui/theme-audit.spec.js › /settings/data", "src/components/app/AppHeaderTheme.jsx"),
    ("THEME-GAP-STUDENT", "Medium", "/connections, /notifications, /profile/setup, /teams/new, /learning/sprint/deliverable (+ detail pages not audited)", "Member pages outside the F17 redesign", "These student pages stay light when dark theme is chosen and have no theme switch.", "Only the F17/F23+ sections were built with the themed (light/dark) palette.", "Needs owner go-ahead: give these pages the same themed palette.", "Open – owner decision", "ui/theme-audit.spec.js", "—"),
    ("THEME-GAP-ROLES", "Low", "/admin/*, /college/*, /organizer/*, /judge, /explore", "Admin, faculty, organizer shells + public Explore", "Light only: no dark theme and no switch.", "These shells were designed light-only (Explore has its own fixed design).", "Owner decision: keep light-only, or add dark theme to the role dashboards.", "Open – owner decision", "ui/theme-audit.spec.js", "—"),
    ("SEC-09", "Medium", "All admin + member write APIs", "adminPost / memberPost", "Body validation ran before the session/role check, so outsiders saw field names (found before this E2E run, same day).", "Guard order.", "Session/role first, then schema.", "Fixed", "tests/guard-order.test.js + e2e security.spec.js", "src/lib/server/admin.js, member.js"),
]

TEST_FIXES = [
    ("WebKit form sign-in (2026-12-01)", "WebKit sometimes hydrated after the email was typed and reset that field. The test now refills until both values stick before clicking Log in."),
    ("F29 export assertion (2026-12-01)", "The export correctly contains the student's own submitted interview session (with the key points they already saw); the test wrongly treated those as secrets. It now checks only for auth secrets."),
    ("Empty-state patterns for /quizzes and /rankings", "The pages already show 'No open quiz' / 'No points yet'; the test looked for other words."),
    ("Audit log assertions", "The locator matched a hidden <option> in the filter; it now reads the entries list."),
    ("Team join request", "201 Created is the correct response for a new request; the test expected 200."),
    ("Light/dark background check", "Member pages keep <body> unchanged; the themed surface is behind <main>."),
    ("Touch-target check", "Now applies the WCAG 2.5.8 spacing exception (isolated small links pass)."),
    ("Button variant check", "Compares shared .btn variants only; the teams card CTA is an intentional local variant."),
    ("Quiz hub", "The S14 card shows topic + Start link, not the quiz title."),
    ("Quiz tamper test", "Answers for a non-existent question are rejected (400) – correct security behaviour; the test now asserts that, then submits validly."),
    ("/profile and /search", "Intentional redirects; the route matrix now asserts their targets."),
    ("Cross-browser runs sharing one database", "All projects ran against one DB, so later browsers saw Chromium's data ('empty' pages weren't empty, reward already published). Each browser now gets its own fresh isolated DB (tests/e2e-env/run-all.mjs)."),
    ("WebKit / Mobile Safari sign-in", "WebKit drops `Secure` session cookies on plain http://localhost (production is HTTPS). Safari-engine runs now go through a local test-only HTTPS proxy."),
    ("Typing before hydration", "On slower engines the test typed into the login form before React hydrated and the value was reset. Navigation now waits for network idle before interacting."),
]

BLOCKED = [
    ("Registration with email code, password reset", "SMTP_URL / EMAIL_FROM not configured", "Tested up to the explicit 503 'email unavailable' state; verify-code/complete refuse without a challenge."),
    ("Profile photo + photo post upload", "Cloudinary deliberately off in E2E", "Tested the 503 'images unavailable' state. The live Cloudinary upload/delete round trip was verified separately on 2026-11-30 (F18 TRD)."),
    ("DSA Run / ranked Submit verdicts, TLE/MLE/compile errors, sandbox", "JUDGE_URL / JUDGE_TOKEN not configured", "Tested that no verdict is simulated (503 judge). Java/Python Local practice runs in the browser and isn't driven by these tests."),
    ("Student ID-card verification, recruiter accounts, reward claims by students, automated full account erasure, suspension, password change UI", "Not built in the app", "No tests: these features don't exist yet. (Application tracking, data export and deletion requests were built on 2026-12-01 and are tested.)"),
    ("AI tutor hints and AI interview feedback", "No AI provider configured", "Tested that the interview page shows 'AI feedback isn't set up yet' and that self-scores don't change mastery."),
    ("Dynamic detail pages in the theme audit (/opportunities/[id], /events/[id], /teams/[id], /profile/[id], /dsa/[id], /quizzes/[id]…)", "Audit covers static routes only", "Their parent sections pass; detail pages were exercised functionally, not audited for theme."),
    ("Visual-regression baselines", "Need owner review before approval", "Not generated in this run; brief forbids auto-approving baselines."),
    ("Lighthouse performance (LCP/CLS/INP)", "Not run in this pass", "Last lab measurement on record: landing LCP 0.6 s warm, CLS 0 (2026-11-21, F14 TRD)."),
    ("Physical devices", "Not available", "Mobile results are browser emulation (Pixel 7, iPhone 14), not real phones."),
]

# ---------- workbook ----------
wb = Workbook()


def header(ws, row, cols, widths):
    for i, (c, w) in enumerate(zip(cols, widths), start=1):
        cell = ws.cell(row=row, column=i, value=c)
        cell.font = HEAD_FONT
        cell.fill = HEAD_FILL
        cell.alignment = Alignment(vertical="center", wrap_text=True)
        cell.border = BORDER
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = ws.cell(row=row + 1, column=1)


def body(ws, r, values, status_col=None):
    for i, v in enumerate(values, start=1):
        cell = ws.cell(row=r, column=i, value=v)
        cell.font = BODY
        cell.alignment = Alignment(vertical="top", wrap_text=True)
        cell.border = BORDER
    if status_col:
        st = ws.cell(row=r, column=status_col)
        if st.value in STATUS_FILL:
            st.fill = STATUS_FILL[st.value]


# Test Cases
tc = wb.active
tc.title = "Test Cases"
cols = ["Test ID", "Layer", "Area / Module", "Spec file", "Test title", "Browser / Runtime", "Viewport", "Theme", "Status", "Duration (s)", "Failure (first lines)", "Evidence (trace/screenshot)", "Related bug"]
header(tc, 1, cols, [11, 20, 30, 34, 70, 24, 22, 18, 12, 11, 60, 45, 16])
bug_for = {
    "responsive: no horizontal overflow at 10 viewports › 320x568": "BUG-E2E-UI-01/02",
    "axe (light) › /": "BUG-E2E-A11Y-06",
    "axe (dark) › /": "BUG-E2E-A11Y-06",
}
for n, r in enumerate(rows, start=1):
    related = ""
    for k, b in bug_for.items():
        if r["title"].endswith(k) or (k in r["title"] and r["status"] == "Failed"):
            related = b
    if "theme audit" in r["title"] and r["status"] == "Failed":
        related = "THEME-GAP-ROLES" if any(x in r["title"] for x in ("/admin", "/college", "/organizer", "/judge", "/explore")) else "THEME-GAP-STUDENT"
    body(tc, n + 1, [f"TC-{n:04d}", r["layer"], r["area"], r["file"], r["title"], r["browser"], r["viewport"], r["theme"], r["status"], r["duration"], r["error"], r["evidence"], related], status_col=9)
    tc.cell(row=n + 1, column=10).number_format = "0.00"
last = len(rows) + 1
tab = Table(displayName="TestCases", ref=f"A1:M{last}")
tab.tableStyleInfo = TableStyleInfo(name="TableStyleLight1", showRowStripes=False)
tc.add_table(tab)

# Bugs
bg = wb.create_sheet("Bugs")
header(bg, 1, ["Bug ID", "Severity", "Page / Area", "Component", "Actual (defect)", "Root cause", "Fix", "Status", "Regression test", "Files changed"], [16, 10, 26, 26, 48, 34, 48, 20, 32, 40])
for i, b in enumerate(BUGS, start=2):
    body(bg, i, list(b), status_col=8)

# Test corrections
fx = wb.create_sheet("Test Corrections")
header(fx, 1, ["Test", "Why it was the test, not the app"], [40, 100])
for i, f in enumerate(TEST_FIXES, start=2):
    body(fx, i, list(f))

# Blocked / not covered
bl = wb.create_sheet("Blocked & Not Covered")
header(bl, 1, ["Area", "Reason", "What was verified instead"], [50, 40, 90])
for i, b in enumerate(BLOCKED, start=2):
    body(bl, i, list(b))
    bl.cell(row=i, column=1).fill = STATUS_FILL["Blocked"]

# Environment
env = wb.create_sheet("Environment")
header(env, 1, ["Item", "Value"], [32, 100])
stats = pw.get("stats", {})
env_rows = [
    ("Run date", datetime.now().strftime("%Y-%m-%d %H:%M")),
    ("Application", "Campus Pod production build (next start) from .next-e2e, http://localhost:3197"),
    ("Database", "Isolated in-memory MongoDB replica set 127.0.0.1:27190, discarded after the run. Production DB never used."),
    ("Test data", "Test-only: 2 colleges (*.e2e.test), 6 users (3 students, 1 organizer, 1 admin, 1 faculty) + records created by the tests."),
    ("External services", "SMTP, Cloudinary, judge forced OFF for E2E (their 'unavailable' states are tested)."),
    ("E2E framework", "Playwright 1.65.1 (Chromium, Firefox, WebKit, Pixel 7 + iPhone 14 emulation), @axe-core/playwright"),
    ("Unit/integration", "Vitest 5 with mongodb-memory-server, run serially"),
    ("Cross-browser scope", "Chromium runs every suite; Firefox, WebKit and mobile emulation run the @smoke set. Each browser gets its own fresh isolated DB. WebKit + Mobile Safari run over a local HTTPS proxy (self-signed, test-only)."),
    ("Playwright wall time (s)", round(stats.get("duration", 0) / 1000, 1)),
    ("Re-run", "npm run e2e:build; npx playwright test --project=setup --project=chromium --project=firefox --project=webkit --project=mobile-chrome --project=mobile-safari; npx vitest run --no-file-parallelism"),
    ("HTML report / traces", "playwright-report/index.html, test-results/ (git-ignored)"),
]
for i, e in enumerate(env_rows, start=2):
    body(env, i, list(e))

# Summary (formulas over the Test Cases table)
sm = wb.create_sheet("Summary", 0)
sm["A1"] = "Campus Pod – Test Report"
sm["A1"].font = TITLE
sm["A2"] = "Counts below are formulas over the 'Test Cases' sheet (every row is an executed or scheduled test from the real result files)."
sm["A2"].font = Font(name=FONT, size=9, italic=True)
sm.column_dimensions["A"].width = 34
for c in "BCDEFG":
    sm.column_dimensions[c].width = 14

R = "'Test Cases'!$B$2:$B$" + str(last)  # layer
S = "'Test Cases'!$I$2:$I$" + str(last)  # status
BR = "'Test Cases'!$F$2:$F$" + str(last)  # browser
AR = "'Test Cases'!$C$2:$C$" + str(last)  # area

hdr = ["", "Total", "Passed", "Failed", "Did not run", "Skipped", "Pass rate"]
row = 4
for i, h in enumerate(hdr, start=1):
    c = sm.cell(row=row, column=i, value=h)
    c.font = HEAD_FONT
    c.fill = HEAD_FILL


def stat_row(r, label, crit_range=None, crit=None):
    sm.cell(row=r, column=1, value=label).font = BOLD if crit is None else BODY
    extra = f',{crit_range},"{crit}"' if crit_range else ""
    if crit_range:
        sm.cell(row=r, column=2, value=f"=COUNTIFS({crit_range},\"{crit}\")")
    else:
        sm.cell(row=r, column=2, value=f"=COUNTA({S})")
    for col, st in zip((3, 4, 5, 6), ("Passed", "Failed", "Did not run", "Skipped")):
        sm.cell(row=r, column=col, value=f'=COUNTIFS({S},"{st}"{extra})')
    sm.cell(row=r, column=7, value=f"=IF(B{r}-E{r}-F{r}=0,0,C{r}/(B{r}-E{r}-F{r}))")
    sm.cell(row=r, column=7).number_format = "0.0%"
    for col in range(1, 8):
        sm.cell(row=r, column=col).border = BORDER
        if col > 1:
            sm.cell(row=r, column=col).font = BODY


stat_row(5, "All tests")
stat_row(6, "  E2E (Playwright)", R, "E2E (Playwright)")
stat_row(7, "  Unit/integration (Vitest)", R, "Unit/integration (Vitest)")

r = 9
sm.cell(row=r, column=1, value="By browser / runtime").font = BOLD
r += 1
for b in ["Chromium (setup)", "Chromium", "Firefox", "WebKit (Safari engine)", "Mobile Chrome (emulated)", "Mobile Safari (emulated)", "Node (in-memory MongoDB)"]:
    stat_row(r, "  " + b, BR, b)
    r += 1

r += 1
sm.cell(row=r, column=1, value="By area").font = BOLD
r += 1
for a in sorted({x["area"] for x in rows}):
    stat_row(r, "  " + a, AR, a)
    r += 1

r += 1
sm.cell(row=r, column=1, value="Bugs").font = BOLD
r += 1
BS = f"Bugs!$H$2:$H${len(BUGS) + 1}"
for label, formula in [
    ("Bugs identified", f"=COUNTA(Bugs!$A$2:$A${len(BUGS) + 1})"),
    ("Bugs fixed", f'=COUNTIF({BS},"Fixed")'),
    ("Open – owner decision", f'=COUNTIF({BS},"Open – owner decision")'),
    ("Test-expectation corrections", f"=COUNTA('Test Corrections'!$A$2:$A${len(TEST_FIXES) + 1})"),
    ("Blocked / not-covered areas", f"=COUNTA('Blocked & Not Covered'!$A$2:$A${len(BLOCKED) + 1})"),
]:
    sm.cell(row=r, column=1, value="  " + label).font = BODY
    sm.cell(row=r, column=2, value=formula).font = BODY
    r += 1

r += 1
sm.cell(row=r, column=1, value="Release readiness").font = BOLD
r += 1
failed = [x for x in rows if x["status"] == "Failed"]
open_bugs = [b[0] for b in BUGS if b[7] != "Fixed"]
if not failed and not open_bugs:
    verdict = "All executed tests pass and no open bugs remain. Still review 'Blocked & Not Covered' before release."
else:
    parts = []
    if failed:
        parts.append(f"{len(failed)} executed test(s) still fail: " + "; ".join(sorted({' › '.join(x['title'].split(' › ')[-2:]) + ' [' + x['browser'] + ']' for x in failed}))[:600])
    if open_bugs:
        parts.append("open bug(s) awaiting owner decision: " + ", ".join(open_bugs))
    verdict = "NOT release-ready yet. " + ". ".join(parts) + ". Email registration/password reset, image upload (in E2E) and ranked DSA can't be tested until SMTP, Cloudinary and the judge are configured – see 'Blocked & Not Covered'."
sm.cell(row=r, column=1, value=verdict).font = BODY
sm.merge_cells(start_row=r, start_column=1, end_row=r, end_column=7)
sm.cell(row=r, column=1).alignment = Alignment(wrap_text=True, vertical="top")
sm.row_dimensions[r].height = 60

for ws in wb.worksheets:
    for row_cells in ws.iter_rows():
        for c in row_cells:
            if c.font is None or c.font.name != FONT:
                c.font = Font(name=FONT, size=c.font.size if c.font else 10, bold=c.font.bold if c.font else False, italic=c.font.italic if c.font else False, color=c.font.color if c.font else None)

wb.calculation.fullCalcOnLoad = True
# Theme Audit (one row per static route, from the theme-audit attachments)
ta = wb.create_sheet("Theme Audit")
header(ta, 1, ["Route", "Signed in as", "Result", "Dark theme works", "Light theme works", "Theme switch", "Light blocks left in dark (count)", "Examples", "Native controls not dark", "Light form fields in dark"], [34, 14, 12, 16, 16, 14, 16, 60, 40, 40])
audit_rows = []


def walk_audit(suite):
    for s2 in suite.get("suites", []) or []:
        walk_audit(s2)
    for spec in suite.get("specs", []) or []:
        if not spec["title"].startswith("theme audit"):
            continue
        for test in spec["tests"]:
            if test.get("projectName") != "chromium":
                continue
            last = (test.get("results") or [{}])[-1]
            att = next((a for a in last.get("attachments", []) if a.get("name") == "theme-audit" and a.get("body")), None)
            if not att:
                continue
            import base64
            o = json.loads(base64.b64decode(att["body"]).decode("utf-8"))
            title = spec["title"].replace("theme audit ", "")
            route, _, role = title.partition(" (")
            d, l = o["dark"], o["light"]
            audit_rows.append([route, role.rstrip(")") or "signed out", "Passed" if last.get("status") == "passed" else "Failed", "Yes" if d["surface"] < 0.2 else "No (stays light)", "Yes" if l["surface"] > 0.5 else "No (stays dark)", "Yes" if d["toggle"] else "No", d["islandCount"], "; ".join(d["islands"][:3]), ", ".join(d["controls"]), ", ".join(d.get("lightFields", []))])


for s1 in pw["suites"]:
    walk_audit(s1)
for i, r in enumerate(sorted(audit_rows), start=2):
    body(ta, i, r, status_col=3)

wb.save(OUT)
print(json.dumps({"rows": len(rows), "e2e": sum(1 for x in rows if x["layer"].startswith("E2E")), "unit": sum(1 for x in rows if x["layer"].startswith("Unit")), "by_status": {s: sum(1 for x in rows if x["status"] == s) for s in {x["status"] for x in rows}}}))
