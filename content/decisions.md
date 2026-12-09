# Decisions

2026-12-08 · Build the AI news archive as static Astro routes. Reason: complete HTML, stable story/company/topic/week URLs, and a credential-free public build. Export only allowlisted editorial stories from the private digest, keep operational notes private, and use Jev labels with explicit editorial review. Preserve the existing Worker account and domains when access fails. Proof: scripts/sync_ai_news.py and content/assets/2026-12-08/ai-news-verification.json.
