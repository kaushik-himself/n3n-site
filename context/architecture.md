# Architecture

```mermaid
flowchart LR
  R[Readers] -->|n3n.lol, www, nehanupoor.com, www| W[Worker n3n-site]
  AI[Claude / ChatGPT / Codex] -->|POST /mcp| W
  W -->|/mcp| M[mcp.js: bundled ai-news.json]
  W -->|/api/substack.xml| F[feed.js] --> SS[(Substack public feed)]
  W -->|everything else| A[(static assets: dist/)]
  A -.->|/reading/ iframe| RR[reading.nehanupoor.com, separate project]
  GH[GitHub main] -->|Workers Builds| W
  Mac[Neha's Mac: sync_ai_news.py via Infisical] -->|gh api| DG[(private daily-ai-digest)]
  Mac -->|PR with content/ai-news.json| GH
```

## Files

| File | Holds |
|---|---|
| `wrangler.jsonc` | Worker name, pinned account (56f0fb41…), four custom domains, `preview_urls: false`, assets with `run_worker_first` for `/api/substack.xml` and `/mcp`, `MCP_LIMITER` rate limit |
| `worker/index.js` | entry: `/mcp` (rate limit, header) else `feed.js` |
| `worker/feed.js` | fixed Substack feed proxy (not a general proxy), 2 MiB cap, 60 s cache; else static assets |
| `worker/mcp.js` | MCP server over the bundled snapshot |
| `src/layouts/` | `DesktopLayout` (personal site), `NewsLayout` (AI news, client router), `LegalLayout`, `Layout` |
| `src/components/desktop/` | desktop shell and app HTML; `NewsCard`, `NewsCollectionToolbar`, `WeeklyNewsHome`, `SiteHead` |
| `src/pages/` | `index`, `writing/`, `reading`, `agents-skills`, `ai-news/[...path]`, `ai-news/rss.xml`, `sitemap.xml`, `privacy`, `terms` |
| `src/lib/ai-news.ts`, `src/lib/news-browse.js` | news routes from the snapshot; grouping, filters, months |
| `src/content/blog/` | local articles (schema in `src/content/config.ts`) |
| `scripts/sync_ai_news.py` | the AI news importer (allowlist, Jev labels, editorial copy) |
| `scripts/sync_substack.py` | Substack metadata snapshot, run by `prebuild`/`predev` |
| `scripts/check-discovery.py` | public-page contract checks on `dist/` |
| `content/ai-news*.json` | public snapshot, editorial copy, label reviews, highlights |
| `content/log.md`, `decisions.md`, … | content log; `content/assets/` holds dated verification evidence (Git LFS for media) |
| `docs/` | `mcp.md`, desktop release note, AEO audit, verification records |
| `prototypes/desktop/` | the approved design reference, not served |

Generated and ignored: `dist/`, `src/generated/` (importer review reports), `output/`, `.wrangler/`.

## Data

- **No database and no runtime secrets.** The Worker's only bindings are `ASSETS` and `MCP_LIMITER`.
- **Importer access:** the digest is read with `gh api` (the local GitHub login); the Jev key (`JEV_API_KEY` or `TYPESAFE_API_KEY`) comes from Infisical (env dev, run from `~/Neha/Content`), only in the process environment.
- Jev results are cached in `src/generated/ai-news-classifications.json` (ignored) so reruns don't repeat paid calls.

## Deploy

1. Normal path: merge to `main`; Cloudflare **Workers Builds** (GitHub connection) builds and deploys in the pinned account. Check the merged commit's `Workers Builds: n3n-site` run with `gh`, then the real URLs.
2. A feature-branch Workers build makes a version but does not publish it to the custom domains.
3. Fallback only: `npm run deploy` (`astro build` + `wrangler deploy --keep-vars`), and only from a login already authorised for the pinned account. Neha's saved local Wrangler login is not (error 10000).
4. Never change the account id, domains or credentials to get past an access error. Keep preview URLs off.

## Checks

CI (`.github/workflows/checks.yml`, every push and PR, Node 22): `npm ci`, `npm test` (Python `unittest` for both importers, `node --test` for the Worker and news browsing), `npm run build`, `npm run check:discovery`, `npx wrangler deploy --dry-run`. UI changes also get headless browser checks at desktop and phone widths (scripts and results under `content/assets/<date>/` and `docs/verification/`).
