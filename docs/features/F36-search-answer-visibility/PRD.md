# F36 — Search and answer-engine visibility (SEO, AEO, GEO): PRD

Status: built (2026-12-19). Owner request: "हाँ, fix करो", after the audit of the live site.
References: no screenshot. Related: F14 (launch), F31 (public pages).

## Problem
The live audit (2026-12-19) found Lighthouse SEO at 100 on all six public pages, but:
- every public page shares the home page's `og:title`, `og:description` and `og:url`
- no page answers "What is Campus Pod?" directly, and there is no FAQ
- structured data exists only on the home page and doesn't link to the official social profiles, although another account uses the name `@campuspod` on X
- some home headings run together when read as text ("intoReal")
- `sitemap.xml` claims every page changed at build time

## Users
- People searching for Campus Pod or for what it does.
- Search engines and AI assistants that read the public pages.

## Scope
1. Each public page has its own title, description, canonical URL and share tags.
2. A public `/faq` page with short, factual answers, marked up as `FAQPage`.
3. A short "What is Campus Pod?" section on the home page and on `/about`.
4. Structured data on every public page: organization (with `sameAs`), site, page, breadcrumbs.
5. Links to LinkedIn, YouTube and X in the public footers.
6. `/llms.txt`: a plain-text summary with links. Its effect on AI assistants is unproven.
7. `sitemap.xml` includes `/faq` and gives a `lastmod` only where the real date is known.

## Rules
- Answers describe what is built. No user counts, ratings, outcomes or job promises.
- The FAQ markup is generated from the same text visitors see.

## Out of scope (owner)
Own domain, Google Search Console, `CONTACT_EMAIL`, SMTP, and mentions on other sites.

## Acceptance
- Each public page's `og:url` equals its canonical URL, and its `og:title` is its own.
- `/faq` is in the sitemap and reachable from both public footers.
- Structured data parses as JSON on all seven public pages.
- Lighthouse SEO and accessibility stay at 100 on the pages that changed.
