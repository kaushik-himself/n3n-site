# Memory

Lessons worth keeping. Add to it; remove what stops being true.

## Publishing

- **A push, merge or local build is not proof the site updated.** Check the merged `main` commit's `Workers Builds: n3n-site` result, then load the real n3n.lol URLs.
- **Feature-branch Workers builds don't publish.** On 2026-12-08 a branch build passed but `/ai-news/` stayed 404 until PR #10 merged.
- **The local Wrangler login can't deploy this site** (error 10000: it only sees the other Cloudflare account). Don't "fix" it by changing the account id, domains or credentials; use Workers Builds.
- **`/mcp` only knows what was deployed.** It reads the snapshot bundled at deploy time, so it lags until the next deploy.
- **Inside a sandbox, Infisical's CLI couldn't read its keychain login** (2026-12-09). Run the importer with `infisical run` from `~/Neha/Content` where that login works.

## AI news importer

- **Weekly archive gaps.** With `--allow-missing-editions`, the importer publishes available editions and records verified missing dates on the weekly page. A failed fetch or an incomplete Git tree still stops the import.
- **Never approve uncertain labels in bulk.** Check each one against the source and write the reason in `ai-news-label-reviews.json`.
- **Reimporting can drift grouping.** An edited headline naming an integration partner once moved a story's company; reviewed membership is now preserved.
- **Dates:** cards use coverage dates; "Today" uses the Pacific calendar date and becomes "Latest daily news" when stale. Don't present catch-up coverage as announced today.
- **Never infer a release** from a GitHub trend, commit or HN post; label them as dated observations.

## UI

- **Measure the first useful story's position on a phone,** on every collection route, not only the landing (390×700 and 375×600). A compact landing once led to a full-screen filter form.
- **Bind on `astro:page-load`,** not page load: the client router doesn't reload the document, so load-only handlers die after one click.
- **Plain route links need the same responsive styling** as scripted desktop controls (the sidebar marker bug).
- **Keep full HTML on every page** (articles, sources, links) for search and no-JavaScript readers.
- Browser checks are Chromium viewport emulation, not real-device tests; say so in reports.

## Repo

- The repo is `kaushik-himself/n3n-site`, shared. Work on a branch and open a draft PR; no direct pushes to `main`.
- Stage files by name. Video, GIF and audio under `content/` go through Git LFS (`content/.gitattributes`).
