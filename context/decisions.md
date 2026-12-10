# Decision log

Newest first. From `git log`, the PRs and `content/decisions.md` (which has the longer reasons).

| Date | Decision | Why |
|---|---|---|
| 2026-12-09 | `/mcp` rate limited to 60 requests a minute per IP; `X-MCP-Rate-Limit` header shows the limiter is active (PRs #18, #19). | The endpoint is public with no sign-in; the header proves the binding reached production. |
| 2026-12-09 | Public read-only digest MCP at `/mcp` over the bundled public snapshot: no storage, no secrets, no URL fetching (PR #18). | Neha asked for a digest connector agents can search. Reusing the reviewed export keeps private editions private. |
| 2026-12-09 | Content log entries stay on `main` only; PRs mention them instead. | |
| 2026-12-09 | Landing order: weekly top picks → dated daily edition → Explore. Daily membership kept apart from complete weeks; quiet days record zero stories (PR #16). | Top picks are enough weekly coverage; a day never borrows other stories. |
| 2026-12-09 | Browse and Search & filter start closed, as a compact menu and sheet; the redundant Stories heading removed (PRs #16, #17). | The full filter form took 499 px of a phone screen. |
| 2026-12-09 | Landing is a compact preview (three top links first); full archive at `/ai-news/archive/`; Astro client router with a persistent shell (PR #14). | Neha's screenshot: the first phone screen showed branding, not news. |
| 2026-12-09 | The AI news sidebar link uses its own marker (`data-site-link`), not a fake desktop panel id (PR #15). | A fake panel id would change click behaviour. |
| 2026-12-08 | Group by first coverage month with real month URLs; highlights are editorial picks with reasons, never a popularity ranking; Hardware, GitHub and HN sections stay AI-only (PR #13). | Stable browsing without JavaScript; AI-only confirmed by Neha. |
| 2026-12-08 | Reviewed copy keyed by story id and source hash, required before publishing; only substantive AI Stockduty stories (PR #12). | Clear titles serve readers without losing caveats or citations. |
| 2026-12-08 | Publish through the GitHub → Cloudflare Workers Builds connection on `main` (PR #11). | The local Wrangler login can't reach the site's account; the connection can. |
| 2026-12-08 | AI news as static Astro routes from an allowlisted export of the private digest, with Jev labels and explicit review (PR #10). | Full HTML and stable URLs; a public build with no credentials; operational notes stay private. |
| 2026-11-04 | Writing merges live Substack metadata (Worker feed, 60 s cache) with a saved snapshot; Hello World removed (PR #9). | New posts appear without a deploy; builds survive Substack outages. |
| 2026-11-03 | Approved desktop design goes live on real routes; every app and article has its own URL (PRs #4, #5). | The prototype existed only as a preview; direct URLs are needed for search. |
| 2026-11-03 | Canonical articles, sitemap, robots and JSON-LD added after an AEO audit (PR #4, `docs/audits/`). | The audit found discovery incomplete. |
| 2026-10-27 | Public `/privacy/` and `/terms/` for the private Hermes assistants (PR #3). | Needed as Google OAuth branding URLs. |
| 2026-10-07 | Site redesigned around writing and the Reading Room; Writing links go to Substack (PRs #1, #2). | |
