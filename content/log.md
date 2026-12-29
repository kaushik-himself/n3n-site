# Build log

## 2026-12-12 · One repository can have many releases

The importer previously risked treating a new release as a repeat of an older repository spotlight. Release-specific identities preserve both stories even when their citations share a repository URL.

Proof: bc41235c4c2d

Angles: [equip] Use the identity of the event as the deduplication key.

## 2026-12-09 · Daily news follows weekly highlights; filters stop occupying a screen
Changed the landing order to top weekly picks → today’s dated daily stories → Explore. Imported 17 AI stories from the December 9 archived newsletter at pinned source revision 941e3c2; excluded 3 general market Stockduty items. The archive now has 104 stories. All 87 previous story records and the completed 82-story week remain unchanged. Added explicit daily membership/order and /ai-news/day/2026-12-09/; importing a day cannot create an incomplete weekly edition.
The full filter form had measured 499px on a phone. Daily, weekly and archive filters now start as a closed 46px disclosure, with active-filter counts and state restoration. Repeated collection headers and mobile card summaries no longer push headlines down; the first story heading appears at 380px, 412px and 418px respectively at 390×700. The compact landing still fits all 3 top picks in the first fold and Explore within 3 screens.
Fixed reimport grouping drift: reviewed company membership is preserved when an edited headline names an integration provider. Quiet daily editions record zero items instead of borrowing unrelated same-date stories. Today labels use Pacific calendar dates and become Latest daily news when stale. Daily website publication now follows the newsletter archive merge; weekly publishing preserves daily records and the compact controls. Schedules unchanged.
Proof: 22 Python tests, 7 Node tests, 36 headless assertions, 149-page build, discovery for 142 news routes and Wrangler dry run pass. Sources, copy-review resolutions and measurements: assets/2026-12-09/today-verification.json. Jev reviewed all 17 rewrites; 10 flags were checked against source facts with explicit resolutions, including one clarified paper title. UI review recorded separately. No full document navigations in the internal flow.
Media: today-filters-before.png → today-daily-mobile.png, today-weekly-mobile.png, today-archive-mobile.png; today-home-mobile.png, today-scroll-2.png and today-home-desktop.png in assets/2026-12-09/.
Angle: [equip] Test the first fold on every collection route: a compact homepage can still lead to a full-screen filter form.

## 2026-12-09 · AI news follows the desktop sidebar layout
The AI news anchor was missing the marker used by the sidebar CSS. At390px its text stayed visible in the icon rail while Home hid its text. Added a distinct navigation-link marker and included it in shared sizing, label and focus styles without letting the desktop-panel script intercept the route. Eleven browser checks pass at390px and1440px; the link opens /ai-news/ normally. Build and discovery pass. Evidence: assets/2026-12-09/sidebar-link-*.png, check-sidebar-link.js and sidebar-link-verification.json.
Angle: [equip] An ordinary route link needs the same responsive styling as scripted navigation controls.

## 2026-12-09 · Top stories now fit in the first mobile screen
Neha’s screenshot exposed a landing page that spent its first screen on branding, breadcrumbs, introduction and navigation. Replaced it with Weekly AI News, one coverage date, three compact linked headlines, then six additional weekly stories without repeating those picks. Full editions and the complete archive remain reachable; filters now live with the complete archive at /ai-news/archive/.
Measured at390x700: first top story starts181px instead of676px (494px earlier); all three finish381px; weekly news starts397px instead of2163px (1766px earlier). Hardware/GitHub/HN browsing links finish1388px, within two viewport heights. All three priorities also pass375x600 and430x800. Primary headlines16px; main top-story targets64px or taller.
Internal article and collection links now use Astro’s client router with a persisted header/footer. The tested flow recorded zero full document navigations; back/forward, route titles/canonicals and filter restoration pass. Direct URLs and no-JavaScript article/archive reading remain valid. All87 story records are unchanged. Source dates are available in a compact disclosure on article views.
Proof: assets/2026-12-09/check-mobile-shell.js and mobile-shell-verification.json;45 browser assertions,19 Python tests,6 Node tests,129-page build, discovery for122 news pages and Wrangler dry run pass. Jev1.14.0 returned pass for mobile readability (0.92 confidence) and client navigation (1.0). These are Chromium viewport checks, not a real-device Safari or comprehension study. Weekly automation now preserves the compact layout and client-routing checks.
Media: assets/2026-12-09/mobile-before.png → mobile-screen-1.png, mobile-screen-2.png, mobile-screen-3.png and mobile-redesign-desktop.png.
Angle: [equip] Measure the first useful story’s position on a phone, not just whether the site has a mobile stylesheet.

## 2026-12-08 · Filterable AI archive, monthly pages and project discovery
Added intersecting company/topic/news-type/month filters with search, result counts, reset and no-results states. The homepage now groups the full archive by first coverage month; dedicated month routes and project/community routes are static and included in the sitemap. Weekly pages retain their own editions, with three explicit editorial picks stored by story ID.
Added five directly sourced December 8 selections: one established AI robotics project, two GitHub Trending projects and two Show HN discussions. Total: 87 stories, November 6 and December 81, with all 82 prior story records unchanged. These snapshots are not inserted into the earlier complete week. Activity counts are dated observations, not launch dates or evidence of quality.
Both automation prompts now include the three AI-only public sections and preserve their daily 9am / Monday 10am Pacific schedules. The weekly job also maintains reviewed highlights. Source checks are agent-run; the separate newsletter candidate collector was not changed. Neither scheduled run was triggered as a test.
Proof: src/lib/news-browse.js, scripts/news-browse.test.js, scripts/test_ai_news.py; 19 Python tests, 6 Node tests, 31 headless browser assertions, build (128 pages), discovery (121 news pages) and Wrangler dry run pass. Sources and verification: assets/2026-12-08/ai-news-discovery-sources.json and ai-news-browse-verification.json. Jev UI review recorded separately.
Media: Before assets/2026-12-08/ai-news-search-desktop.png and ai-news-search-mobile.png; after ai-news-browse-desktop.png, ai-news-browse-filters.png, ai-news-browse-mobile-top.png and ai-news-browse-mobile-filters.png in the same folder.
Angle: [equip] Combine company, topic, news type and month without making an AI news archive depend on JavaScript for reading.

## 2026-12-08 · Search-focused AI news copy and AI-only Stockduty coverage
Rewrote all 71 published titles, summaries and full article bodies; added 11 AI-related Stockduty stories from 33 selected daily-digest candidates. The archive now has 82 stories and 110 static news pages. Existing 71 URLs, original citations and publication dates are unchanged. General market stories stay excluded.
Decision: Keep reviewed copy by stable story ID and source-text hash; the weekly job requires it before publishing. Name the company/product or research method in natural titles and openings, while preserving factual caveats. New business/policy and Baseten/Cerebras/TSMC groups make the added AI coverage browsable. Structured article headlines now exactly match the visible title.
Proof: ai-news-editorial.json, scripts/sync_ai_news.py, ai-news-search-copy-verification.json and check-search-copy-flow.js in assets/2026-12-08. Passed: 18 Python tests, 4 Worker tests, build, discovery checks, Wrangler dry run and 26 headless browser assertions. Jev reviewed copy; remaining flags were checked against source text with reasons recorded in the verification file. Jev screenshot review passed (jev-1.14.0, confidence 0.77). No search-volume, traffic or ranking improvement measured.
Media: Before assets/2026-12-08/ai-news-story.png; after ai-news-search-story.png, ai-news-search-desktop.png and ai-news-search-mobile.png in the same folder.
Angle: [equip] Name the product and what changed in news titles without losing the conditions that make the story accurate.

## 2026-12-08 · AI news becomes a browsable public archive
Decision: Publish static AI news pages from allowlisted editorial sections in the private digest archive. Keep operational coverage notes and non-AI Stockduty stories private. Use Jev for company/topic classification, with explicit review for uncertain labels.
Proof: scripts/sync_ai_news.py, scripts/test_ai_news.py, src/pages/ai-news/[...path].astro. Verification and captured UI evidence will be added before delivery.
Angle: [equip] A source-linked weekly AI archive can be generated without putting private GitHub credentials in the website.

Verified: 71 source-linked stories from the seven November 30–December 6 digest editions; 92 static news pages, 13 Python tests, 4 Worker tests, and 21 headless browser assertions passed. Jev resolved to jev-1.14.0; screenshot review passed (0.82 confidence). SEO checks cover full initial HTML, citations, unique titles/descriptions, canonicals, article/breadcrumb schema, sitemap, RSS and navigation links.
Proof: content/assets/2026-12-08/ai-news-verification.json and check-news-flow.js. Media: ai-news-desktop.png, ai-news-mobile.png, ai-news-story.png in the same folder.
Publishing remains blocked by Cloudflare account access; no account, domain or production deployment was changed. Weekly publishing automation created for Monday at 10 a.m. Pacific, with the initial merge and deployment-access checks.

Production follow-up: The existing GitHub-to-Cloudflare Workers Builds connection publishes in the correct account despite the local login limitation. Feature-branch build succeeded but the route remained 404; after PR #10 merged at 269ccf3, the production route returned 200. The weekly job now uses that connected main-branch publishing path before any authorized local fallback. No account or domain was changed. Production verification is recorded in ai-news-production-verification.json beside the local checks.
