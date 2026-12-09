# Build log

## 2026-12-08 · AI news becomes a browsable public archive
Decision: Publish static AI news pages from allowlisted editorial sections in the private digest archive. Keep operational coverage notes and non-AI Stockduty stories private. Use Jev for company/topic classification, with explicit review for uncertain labels.
Proof: scripts/sync_ai_news.py, scripts/test_ai_news.py, src/pages/ai-news/[...path].astro. Verification and captured UI evidence will be added before delivery.
Angle: [equip] A source-linked weekly AI archive can be generated without putting private GitHub credentials in the website.

Verified: 71 source-linked stories from the seven November 30–December 6 digest editions; 92 static news pages, 13 Python tests, 4 Worker tests, and 21 headless browser assertions passed. Jev resolved to jev-1.14.0; screenshot review passed (0.82 confidence). SEO checks cover full initial HTML, citations, unique titles/descriptions, canonicals, article/breadcrumb schema, sitemap, RSS and navigation links.
Proof: content/assets/2026-12-08/ai-news-verification.json and check-news-flow.js. Media: ai-news-desktop.png, ai-news-mobile.png, ai-news-story.png in the same folder.
Publishing remains blocked by Cloudflare account access; no account, domain or production deployment was changed. Weekly publishing automation created for Monday at 10 a.m. Pacific, with the initial merge and deployment-access checks.

Production follow-up: The existing GitHub-to-Cloudflare Workers Builds connection publishes in the correct account despite the local login limitation. Feature-branch build succeeded but the route remained 404; after PR #10 merged at 269ccf3, the production route returned 200. The weekly job now uses that connected main-branch publishing path before any authorized local fallback. No account or domain was changed. Production verification is recorded in ai-news-production-verification.json beside the local checks.
