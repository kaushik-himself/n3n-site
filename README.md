# n3n — Neha Nupoor

Personal desktop-style website built with Astro and hosted as the `n3n-site` Cloudflare
Worker with static assets. The same deployment serves n3n.lol, www.n3n.lol,
nehanupoor.com, and www.nehanupoor.com. The canonical address is n3n.lol.

## Develop and deploy

```sh
npm ci
npm run dev
npm run build
npx wrangler deploy --keep-vars
```

The checked-in Wrangler configuration preserves all four existing domains and
pins the owner's Cloudflare account. Wrangler requires an authorized login to
that account. Keep preview deployments disabled. Review changes through a
feature branch and draft PR before merging. GitHub is the code source; a push
alone does not prove Cloudflare deployed it.

## Writing

Writing navigation opens the local `/writing/` index. Each published content entry has a canonical `/writing/<slug>/` HTML page. The Writing list merges local articles with public Substack post metadata, newest first. Substack posts open on Substack. `prebuild` and `predev` fetch a metadata snapshot using Python 3; a saved snapshot keeps builds and initial HTML usable if Substack is unavailable. No full Substack article is republished.

Opening Writing also checks `/api/substack.xml`, a Worker endpoint that fetches only the fixed public feed and caches it for 60 seconds. Readers can use Refresh posts to check again. Failed requests preserve the saved list. New Substack posts can appear without a site deployment; local article pages and the search-visible snapshot update on the next build. Set `draft: true` to exclude unfinished posts from both page generation and the sitemap. The agent build brief is published at `/writing/build-with-an-ai-agent/`.

`/sitemap.xml` is generated from the same published collection. `/robots.txt` allows crawling and declares that sitemap. Page metadata includes canonical URLs, social images, and accurate Person/WebSite/WebPage or BlogPosting JSON-LD. Run `python3 scripts/check-discovery.py` after building to check these public-page contracts.

## Privacy, terms, and Google OAuth branding

`/privacy/` and `/terms/` are public static pages on both n3n.lol and
nehanupoor.com. They cover the personal websites and the private
`Hermes - Signups` and `Hermes Personal Work` assistants, with nehan.signup@gmail.com as the support and
privacy contact. Keep their descriptions consistent with the assistant's actual
data handling and configured providers.

The OAuth branding URLs use the canonical domain: `https://n3n.lol/`,
`https://n3n.lol/privacy/`, and `https://n3n.lol/terms/`. Publishing these pages does
not change OAuth permissions, audience, publishing status, or verification.

## Reading room

The Reading Room app at `/reading/` embeds https://reading.nehanupoor.com/#journey. That hostname
and reading.n3n.lol are served by the separate reading-room-public gateway in the
same Cloudflare account, with code in neha-nupoor/reading-room. The writing site
has no reading database credential and never queries the library. Daily and
monthly enrichment remain with the existing reading-room app.


## Desktop interface

The public homepage now uses `src/layouts/DesktopLayout.astro`. It renders the
Home, Writing, Reading Room, and Agents & Skills pages inside one shared frame.
Every app and published article has a real URL. Links enhance into same-window
navigation with browser Back/Forward support, canonical metadata updates, and
local persistence for window geometry. A direct URL always selects that page,
regardless of the previously saved app.

`src/components/desktop/` holds the approved shell and original isolated SVG
artwork. `src/styles/desktop.css` carries its neutral glass styles, and
`src/scripts/desktop.js` manages the window and drawing animation. The separate
prototype remains a visual reference; its Codex iframe wrapper is not the public
site. Manrope fonts and optimized artwork are served from `public/art-assets/`.

Build notes are authored in the GitHub repository's content collection, then
rendered into the published HTML at build time. They do not depend on a runtime
GitHub request. The terminal and wallpaper picker stay hidden in this release.

Before publishing: build, run `npm run check:discovery`, check the desktop and
phone layouts, and test window controls, app navigation, direct article URLs,
and the embedded Reading Room. After deploying, verify the actual custom domains
and the rendered homepage; a passing build alone does not prove the new design
is live.

## AI News Weekly

`/ai-news/` is a clean, static reading section, separate from the desktop shell.
Its latest-week index links to permanent weekly editions, company/topic collections,
and individual source-linked stories. Normal links and complete HTML work without
JavaScript. Search progressively filters the current collection. Pages include
canonical/social metadata, breadcrumbs and article or item-list structured data;
the sitemap and `/ai-news/rss.xml` are built from the checked-in public snapshot.

The private `neha-nupoor/daily-ai-digest` GitHub archive is the input. Only numbered
stories in Product updates, Research & reports, Papers, Hardware projects, Trending GitHub repos, and Hacker News & launches are exported, plus substantive AI-related Stockduty stories after a relevance screen. General market stories,
coverage notes, agent selections and operational logs are excluded. Summaries retain
rollout limits, claim attribution, preprint labels and original citations. Dates on
cards are coverage dates; the original date note is preserved on each story.

Run the importer from the configured Infisical directory, with the website path:

```sh
infisical run --env=dev --silent -- python3 /Users/neha/Neha/Devpod/n3n-site/scripts/sync_ai_news.py --review-file /Users/neha/Neha/Devpod/n3n-site/content/ai-news-label-reviews.json --include-stockduty-ai --require-editorial
```

Default: the preceding complete Monday–Sunday week in America/Los_Angeles.
For backfill, pass `--since YYYY-MM-DD --until YYYY-MM-DD`, using Mondays and an
exclusive end. Use `--allow-missing-editions` for weekly publication with verified
archive gaps. The importer checks one pinned Git revision and records missing dates
on the published week. Without the option, a missing edition stops the import.
Failed fetches still stop publication. The website build
uses `content/ai-news.json` and requires no private archive or classifier credentials.

Jev (`jev-latest`, currently resolved in the snapshot) classifies the primary
organization and topic. Low-confidence results stop publication. Inspect
`src/generated/ai-news-review.json`, verify the uncertainty against original
sources, and add an explicit company/topic/reason resolution keyed by story ID to
`content/ai-news-label-reviews.json`; then rerun with `--review-file`. Successful
results are cached locally, so reruns do not repeat paid calls. Editorial resolutions
can also correct a confident misclassification. Explicit joint announcements appear
under every company named in their headline. Taxonomy labels are navigation aids,
not independently verified authorship claims.

The requested weekly publishing job runs Monday at 10 a.m. Pacific. It imports
all completed weeks after the latest published one, checks the public-only diff,
runs tests, build, discovery and browser checks, then commits and pushes a dedicated
branch. It opens a draft PR, checks the scoped change, merges normally when checks
pass, and uses the existing GitHub-to-Cloudflare Workers Builds connection to publish the merged source. It checks the main-branch deployment and actual website before reporting success. It never
changes account IDs, domains or credentials to bypass access failures. Deployments
must be verified on the real `/ai-news/`, weekly, company, topic and story URLs.
A successful push or local build is not evidence that the website updated.

Use the connected main-branch deployment as the normal publishing path. A successful
feature-branch Workers build can create a version without publishing it to the custom
domains. Check the merged main commit's `Workers Builds: n3n-site` result and verify
the actual `/ai-news/`, weekly, company, topic, story, sitemap and RSS URLs.

The saved local Wrangler login cannot access the account pinned in this site's
configuration (authentication error 10000). This does not prevent the existing
GitHub-to-Cloudflare connection from publishing in the correct account. Do not
change account IDs, domains or credentials to bypass local access failures. Use
local `wrangler deploy --keep-vars` only when an already-authorized fallback is
needed; a failed connected deployment must remain explicit until verified fixed.

### Search-focused editorial copy

`content/ai-news-editorial.json` contains reviewed titles, summaries and full article
text keyed by stable story ID. Each record includes a hash of the archived source
text. The importer applies this copy after classification, preserving story IDs,
slugs, source links, coverage dates and publication dates. A mismatched source hash
requires review. Run with `--require-editorial` so new stories cannot be published
without reviewed copy; missing items are listed in
`src/generated/ai-news-editorial-review.json`. Titles identify the actual company,
product or research method and its concrete contribution. Article openings answer
that subject directly. These are editorial choices, not measured keyword-volume
claims. Preserve rollout restrictions, attribution, uncertainty and limitations;
do not add unsupported claims to make a headline more attractive.

`--include-stockduty-ai` screens the Stockduty stories already selected for the
private daily digest. Jev excludes unrelated market news; uncertain relevance is
held in `src/generated/ai-news-stockduty-review.json`. Explicit inclusion/exclusion
reviews use `includeInAINews` and a reason in `ai-news-label-reviews.json`. Relevant
AI-company business, funding, chip infrastructure and policy stories may qualify;
a passing AI reference in general markets does not. Duplicate official-source
coverage is combined by source, keeping its existing URL and copy. Included stories
retain the Stockduty feed and original reporting/announcement citations. This does
not claim to scan every story on Stockduty itself.

### Browsing, months and weekly picks

The complete archive at `/ai-news/archive/` is grouped by the month of each story’s
first coverage date. The `/ai-news/` landing combines top weekly picks with the latest daily edition. `/ai-news/month/YYYY-MM/` pages are static, canonical and
included in the sitemap. Week pages still contain exactly their own edition.
Search intersects company (including joint announcements), topic, news type and
month filters. Clear filters resets all controls; empty groups disappear with no
results. All stories remain readable without JavaScript, with direct company,
topic, month and section links.

`content/ai-news-highlights.json` stores three editorial picks and reasons per
weekly slug. Picks must reference distinct story IDs in that edition; they are
not an engagement ranking. Update this file with each complete weekly import.
Project/community sections have dedicated `/ai-news/section/hardware/`,
`/ai-news/section/github/` and `/ai-news/section/hacker-news/` routes. The public
importer retains numbered `sectionRank` for these three sections so the most
recent edition’s editorial order survives import.

The December 8 starter selections were checked directly against official project
repositories, GitHub’s weekly Trending page and HN item metadata. They are dated
observations or established-project spotlights, not invented release dates. They
are included in the full archive but not the earlier November 30–December 6 week.
The daily newsletter automation now researches these three AI-only sections; the
weekly publisher imports the same public headings. Source checks remain agent-run;
this change does not add these sources to the separate newsletter candidate collector.

### Compact mobile landing and client navigation

The Weekly AI News landing leads with three concise linked top stories, then up to six
stories from the latest daily edition without repeating those picks.
`shortTitle` in the weekly highlights file is optional; article titles and source
content stay unchanged. The full weekly edition, complete searchable archive,
company/topic/month groups and project/community sections remain direct links.

`NewsLayout` uses Astro 4’s `ViewTransitions` client router with a persistent header
and footer. Internal news links update the view and history without a document
reload; direct URLs still render full initial content for search and no-JavaScript
reading. Filter handlers initialize on `astro:page-load` and restore per-route state
in memory when returning from an article. Do not add page-load-only bindings that
stop working after a client transition.

Mobile acceptance: all three top links fit in a 375×600 viewport first screen; weekly news
begins in that screen; archive/filter/project links appear within three screens.
Use 16px primary headlines and at least 44px main tap targets. The executable flow
and before/after positions are in content/assets/2026-12-09/check-mobile-shell.js
and mobile-shell-verification.json. Measurements are viewport emulation, not a
real-device usability study.

### Daily editions and compact collection filters

Use `sync_ai_news.py --date YYYY-MM-DD --include-stockduty-ai --require-editorial`
to import one complete archived daily edition. This mode retains completed weekly
editions and records explicit daily membership and editorial order in `days`. It
allows a quiet edition with no qualifying items; it does not borrow other stories
from that date. Missing archived files still leave the public snapshot unchanged.
Daily and weekly range arguments are mutually exclusive.

The landing order is top weekly picks → today’s dated daily preview → Explore.
`/ai-news/day/YYYY-MM-DD/` contains the complete daily edition. Earlier coverage is
labelled Latest daily news rather than Today, using Pacific dates; original
announcement dates remain separate. The daily newsletter automation publishes the
site after its archive merge. The weekly job still selects weekly highlights.

All collection views keep Search & filters closed by default. Opening the native
disclosure exposes the complete controls. The summary shows active filters even
when closed, and both values and disclosure state restore after article/back
navigation. Compact phone rows prioritize linked headlines; full summaries and
sources remain in article views. `Browse news` is also a compact disclosure.
Verification covers daily, weekly and archive first-fold positions, not just the
landing page; see content/assets/2026-12-09/today-verification.json.
