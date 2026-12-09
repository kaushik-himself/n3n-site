# Build log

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
