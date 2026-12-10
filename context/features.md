# Features

## 1. Desktop site (`src/layouts/DesktopLayout.astro`, `src/components/desktop/`, `src/scripts/desktop.js`)

Home, Writing, Reading Room and Agents & Skills render inside one shared window frame. Links enhance into same-window navigation with Back/Forward, canonical metadata updates and saved window geometry. A direct URL always picks its own app. On a phone the sidebar becomes an icon rail with a compact dock. Artwork is original SVG plus public-domain paintings with source files (`public/art-assets/`); fonts are self-hosted Manrope. Terminal and wallpaper picker stay hidden. `prototypes/desktop/` is the visual reference only, not the public site.

## 2. Writing and Substack (`src/pages/writing/`, `scripts/sync_substack.py`, `worker/feed.js`)

```mermaid
flowchart LR
  B[npm run build / dev] --> S[prebuild: sync_substack.py]
  S -->|ok| J[(substack-fallback.json)]
  S -->|Substack down| J
  J --> P["/writing/ HTML: local articles + Substack metadata"]
  R[Reader opens Writing] --> F["/api/substack.xml on the Worker"]
  F -->|fixed public feed, cached 60 s| P2[New posts show without a deploy]
  F -->|fails| K[Keep the saved list]
```

Local articles live in `src/content/blog/`; `draft: true` keeps one out of pages and the sitemap. The agent build brief is at `/writing/build-with-an-ai-agent/`.

## 3. Discovery (`src/pages/sitemap.xml.ts`, `public/robots.txt`, `scripts/check-discovery.py`)

Canonical URLs, social images, JSON-LD (Person/WebSite/WebPage, BlogPosting, article and breadcrumb for news), sitemap and RSS. `npm run check:discovery` checks these contracts on the built site.

## 4. AI news (`src/pages/ai-news/`, `src/lib/ai-news.ts`, `src/lib/news-browse.js`)

Static routes from `content/ai-news.json`: landing, `archive`, `companies`, `topics`, `day/YYYY-MM-DD`, `YYYY-week-NN`, `month/YYYY-MM`, `section/{hardware,github,hacker-news}`, `company/<slug>`, `topic/<slug>`, `story/<slug>`, plus `rss.xml`.

- **Landing order:** three weekly top picks → the latest daily edition ("Latest daily news" once stale, by Pacific date) → Explore.
- **Archive** holds every story, grouped by first coverage month.
- **Browse** menu and **Search & filter** sheet start closed; filters (company, topic, news type, month) intersect and restore after an article and Back.
- **Client router:** `NewsLayout` uses Astro's `ViewTransitions` with a persistent header and footer; every page still has full HTML for search and no-JavaScript readers.

## 5. Publishing AI news (`scripts/sync_ai_news.py`)

Runs through Infisical on Neha's Mac; the build itself needs no credentials.

```mermaid
flowchart TD
  D[(private daily-ai-digest, pinned revision)] --> I[sync_ai_news.py]
  I --> A[allowlisted sections only; Stockduty screened for AI]
  A --> C[Jev: company + topic]
  C -->|unsure| H1["stop: review src/generated/ai-news-review.json, add a label review, rerun"]
  C --> E{editorial copy for every story?}
  E -->|no, --require-editorial| H2[stop: write copy in ai-news-editorial.json]
  E -->|yes| W[(content/ai-news.json)]
  W --> T[npm test, build, check:discovery, wrangler dry run, browser checks]
  T --> PR[branch, draft PR, merge after checks]
  PR --> WB[Workers Builds deploys main]
  WB --> V[check the real n3n.lol URLs]
```

A missing archived edition fails before the snapshot changes.

**Daily.** After the newsletter's archive merge, the daily automation runs `--date YYYY-MM-DD`: it adds that day's records and order, allows a quiet day with zero stories, and never creates a weekly edition.

**Weekly (Monday 10:00 Pacific, Codex job `publish-ai-news-weekly-to-n3n-lol`).**

```mermaid
flowchart LR
  M[Mon 10:00 PT] --> F[fetch main; if a daily site PR is in flight, wait for it and start from fresh main]
  F --> R[import every complete week after the last published one]
  R -->|none new| X[no change, no PR]
  R --> HL[3 highlights per new week]
  HL --> P[codex/ai-news-YYYY-MM-DD branch, draft PR]
  P --> G[checks pass → merge]
  G --> B[Workers Builds: n3n-site on main]
  B --> L["verify /ai-news/, week, company, topic, story, sitemap, RSS"]
```

Weekly imports keep existing daily records, URLs and copy.

## 6. Digest MCP (`worker/mcp.js`, `docs/mcp.md`)

`POST https://n3n.lol/mcp`, stateless Streamable HTTP, no sign-in. Tools: `search_news`, `day`, `week`, `story`, `companies`. Reads only the snapshot bundled at deploy, so new news reaches it on the next deploy. Output is marked untrusted source data. Limits: 60 requests a minute per IP (`MCP_LIMITER`), 16 KiB requests, origin allowlist (the four site domains, claude.ai, chatgpt.com, chat.openai.com; no Origin header is accepted). `X-MCP-Rate-Limit` shows whether the limiter is on. Setup steps for Claude, ChatGPT and Codex are in `docs/mcp.md`.

## 7. Policies (`src/pages/privacy.astro`, `terms.astro`)

Public pages covering the personal sites and Neha's two private Hermes assistants; they are the Google OAuth branding URLs. Keep them consistent with what the assistants actually do. Changing them changes no OAuth setting.

## 8. Agents & Skills (`/agents-skills/`)

A desktop app listing tools and skills Neha shares, starting with the open-source Dynamic Visual Reply skill, plus a How it's made tab.
