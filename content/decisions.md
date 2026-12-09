# Decisions

2026-12-08 · Use reviewed titles, summaries and full article text keyed by ID/source hash. Why: clear company/product/topic language serves reader queries while preserving existing URLs and citations; requiring editorial review keeps weekly imports from reverting to vague archive copy. Include only substantive AI-related Stockduty stories with relevance screening and explicit uncertain-item review. Proof: content/ai-news-editorial.json, scripts/sync_ai_news.py, weekly automation publish-ai-news-weekly-to-n3n-lol.

2026-12-08 · Build the AI news archive as static Astro routes. Reason: complete HTML, stable story/company/topic/week URLs, and a credential-free public build. Export only allowlisted editorial stories from the private digest, keep operational notes private, and use Jev labels with explicit editorial review. Preserve the existing Worker account and domains when access fails. Proof: scripts/sync_ai_news.py and content/assets/2026-12-08/ai-news-verification.json.
