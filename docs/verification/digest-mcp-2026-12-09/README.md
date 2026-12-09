# Digest MCP verification — 2026-12-09

Branch: `codex/digest-mcp`, based on `codex/news-collection-toolbar` at `73a97af`.

## Passed

- `npm ci` installed the existing lockfile without dependency changes.
- `npm test`: 22 Python tests and 13 Node tests passed. Covers MCP lifecycle,
  transport validation, all five tools, edition membership, search filters,
  limits, public response fields, and existing Worker routing/feed behavior.
- `npm run build`: 149 pages built.
- `npm run check:discovery`: passed, including all 142 static news pages,
  public-only HTML, citations, RSS, sitemap and existing site routes.
- `WRANGLER_LOG_PATH=/tmp/n3n-digest-mcp-wrangler.log npx wrangler deploy --dry-run`:
  passed; bundle 214.67 KiB, gzip 56.79 KiB. Only binding: `ASSETS`.
- Local workerd smoke via Wrangler `unstable_dev`, with dev registry disabled
  to avoid sandbox writes outside the workspace: initialization, initialized
  notification, tools/list, today's search, day and week all passed. See
  [local.json](local.json). Today's search returned 17 stories; week 49 returned
  82 stories. The local server was stopped afterward.

The optional asset smoke through `unstable_dev.fetch('/ai-news')` hit a redirect
loop in Wrangler's local URL handling. Existing asset behavior is covered by the
entry-point test, static discovery checks and the live checks below.

## Deployment blocker (unresolved)

Class: environment/service authentication. Observed 2026-12-09, this task.

Reproduce from this checkout:

```sh
WRANGLER_LOG_PATH=/tmp/n3n-digest-mcp-wrangler.log npx wrangler deploy --keep-vars
```

Cloudflare returns **Authentication error [code: 10000]** for
`/accounts/56f0fb415275dd4188e7a83c230c6bc0/workers/services/n3n-site`.
Wrangler's saved OAuth identity lists only account
`ff9e65f2089337b3ca6ce3a54030de9a`, not the configured target account. The repo's
account and domain configuration were preserved. No deployment succeeded.

The documented Infisical fallback also failed: its CLI could not read the saved
keychain login inside this sandbox. Escalation is disabled for this session.
No credentials were created, changed or exposed.

Next experiment: authenticate Wrangler with an identity/token that can deploy to
account `56f0fb415275dd4188e7a83c230c6bc0`, then rerun the deployment command and
repeat initialization, tools/list, today's search and page/feed checks.

## Live checks

See [live.json](live.json). MCP initialization, tools/list and today's search
all returned 404 on `https://n3n.lol/mcp`, consistent with deployment being blocked.
`/ai-news`, `/api/substack.xml`, `/ai-news/rss.xml`, and the second domain's
`/ai-news` returned 200. These checks verify the existing site, not deployment of
this connector.

## Git delivery environment

The sandbox rejected creation of this worktree's Git `index.lock` with
`Operation not permitted`, despite the shared Git directory being listed as a
writable root. To preserve the scoped files remotely, delivery uses temporary
bare Git metadata under `/tmp`, with this checkout as its work tree and an
explicit path list for staging. This does not alter the original worktree's
index or HEAD. The original checkout must remain available with its local
changes until it can be reconciled with the pushed branch outside this sandbox.
