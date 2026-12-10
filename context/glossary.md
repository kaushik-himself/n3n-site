# Glossary

**n3n.** The site's mark and name. n3n.lol is the canonical domain; nehanupoor.com serves the same deployment.

**Desktop.** The personal site's interface (`DesktopLayout.astro`): Home, Writing, Reading Room and Agents & Skills open as apps in one window frame with a dock. Every app and article still has a real URL.

**App.** One page inside the desktop frame. Links between apps change the window in place and update the URL, title and metadata.

**Writing.** `/writing/`: local articles from the `blog` content collection merged with public Substack post metadata, newest first. Substack posts open on Substack; no full Substack article is republished.

**Snapshot (Substack).** `content/substack-fallback.json`, saved by `scripts/sync_substack.py` before each build or dev run, so builds work when Substack is down.

**Reading Room.** `/reading/`, an iframe of reading.nehanupoor.com. A separate project and Worker; this site holds no reading credential.

**Daily digest.** Neha's private newsletter archive, GitHub `neha-nupoor/daily-ai-digest`, one edition a day (`editions/YYYY-MM-DD.md`). The only input to AI news.

**AI news.** `/ai-news/`, the public, static, source-linked slice of the digest. Page title: Weekly AI News.

**Public snapshot.** `content/ai-news.json`: every published story, day and week. The build and `/mcp` read only this file.

**Edition.** A **daily edition** (`/ai-news/day/YYYY-MM-DD/`) is one archived newsletter day, in its editorial order. A **weekly edition** (`/ai-news/YYYY-week-NN/`) is a complete Monday–Sunday Pacific week. A partial week is never published.

**Coverage date.** The date a story appeared in the digest. Cards and `/mcp` filters use it. The source's own announcement date stays in the story's **date note**.

**Section.** The digest heading a story came from. Public: Product updates, Research & reports, Papers, Hardware projects, Trending GitHub repos, Hacker News & launches, plus screened Stockduty stories.

**Stockduty.** A market-news source in the digest. Only substantive AI stories pass a Jev relevance screen (`--include-stockduty-ai`); general market news stays private.

**Company / topic.** Navigation labels from Jev classification (`COMPANIES`, `TOPICS` in `scripts/sync_ai_news.py`). Not authorship claims. A joint announcement appears under every company in its headline.

**Label review.** An explicit company/topic (or include/exclude) decision with a reason, keyed by story ID, in `content/ai-news-label-reviews.json`. Needed when Jev is unsure.

**Editorial copy.** Reviewed titles, summaries and article text in `content/ai-news-editorial.json`, keyed by story ID and **source text hash**. A changed source hash needs review again. `--require-editorial` holds any story without it.

**Highlights / top picks.** Three editorial picks with reasons per weekly edition, in `content/ai-news-highlights.json`. Not a popularity ranking. Optional `shortTitle`.

**Jev.** The low-cost classifier model (`jev-latest`) used for labels, Stockduty screening and copy and screenshot reviews. Its results are cached, so reruns don't pay again.

**Workers Builds.** Cloudflare's GitHub connection that builds and deploys `n3n-site` from `main`. The normal publishing path.

**Digest MCP.** The public connector at `https://n3n.lol/mcp` ("Neha's AI digest"): five read-only tools over the public snapshot.

**Content log.** `content/` files (`log.md`, `decisions.md`, `numbers.md`, `angles.md`, `quotes.md`, `assets/`): the build record kept for future posts, with a post-commit triage hook in `content/.hooks/`.
