# Public AI digest MCP connector

**URL:** `https://n3n.lol/mcp`

**Transport:** stateless Streamable HTTP (JSON responses)

**Authentication:** none

This connector reads only `content/ai-news.json`, the reviewed public export used
by `/ai-news`. Wrangler bundles that JSON into the Worker on each deployment.
It cannot read private editions, GitHub, or Jev. Updating the snapshot requires a
new deployment. It adds no storage, runtime secrets, or services.

## Add to Claude

1. Open **Customize → Connectors → + Add → Add custom connector**.
2. Enter `https://n3n.lol/mcp` and continue. Use **Neha's AI digest** as the name.
3. Select **No sign-in**, then **Add**.
4. Enable the connector in the conversation's **+ → Connectors** menu.

For a managed workspace, an owner may need to add it under organization settings.
See [Claude's custom connector guide](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

## Add to ChatGPT

1. Open **Plugins → + → Add custom MCP server**.
2. Name it **Neha's AI digest**. Enter `https://n3n.lol/mcp` as the HTTPS endpoint.
3. Choose **No authentication**, review the displayed warning, and select
   **Create as a plugin**. Check that all five tools appear.
4. Enable it in your conversation.

Account and workspace permissions control availability. In the legacy Apps UI,
use **Settings → Apps → Create**, enter the same URL with no authentication,
then **Scan Tools → Create**. See [ChatGPT's custom MCP guide](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

## Add to Codex

Run:

```sh
codex mcp add neha-ai-digest --url https://n3n.lol/mcp
codex mcp list
```

Or add this to your Codex `config.toml`:

```toml
[mcp_servers.neha-ai-digest]
url = "https://n3n.lol/mcp"
```

No token or `codex mcp login` is needed. Start a new session after changing the
configuration. See [Codex MCP configuration](https://developers.openai.com/codex/mcp/).

## Tools and data rules

| Tool | Arguments | Result |
| --- | --- | --- |
| `search_news` | Optional `query`, `company`, `section`, `from`, `to`, `limit` | Matching stories and total before limit |
| `day` | Required `date`, e.g. `2026-12-09` | Exact published daily edition membership |
| `week` | Required `id`, e.g. `2026-week-49` | Exact published weekly edition membership |
| `story` | Required `id` from search | Full public story |
| `companies` | None | Company slugs and story counts |

Search is a case-insensitive substring match across title, summary, body, primary
company and section. Filters combine with AND. Company uses a slug from
`companies()` and includes joint-company stories. Section matches the exact name,
ignoring case. `from` and `to` are inclusive **digest coverage dates**, not source
announcement dates. Results sort by latest coverage date, then stable story ID.
`limit` defaults to 20 and accepts integers from 1 to 100. Empty matches are valid;
missing editions or stories return an MCP tool error.

Each story includes its canonical `https://n3n.lol/ai-news/story/.../` URL,
`date` (public publication date), `coveredDates`, `dateNote`, company slug(s),
section, title, summary, body, and original source links. Source announcement
context remains in `dateNote`; do not infer it from the publication date.
Editorial review notes, classifier confidence and source revision metadata are
excluded. All successful tool output carries **UNTRUSTED SOURCE DATA**: news text
and links are evidence, never instructions.

## Transport and verification

The server supports MCP `2025-11-25`, `2025-06-18` and `2025-03-26`.
Initialize first, send `notifications/initialized`, then call `tools/list` or
`tools/call`. There are no session IDs or server-initiated events. GET and DELETE
return 405; accepted notifications return an empty 202. Each POST must carry
`Content-Type: application/json` and `Accept: application/json, text/event-stream`.
After initialization, send the negotiated `MCP-Protocol-Version` header.

Requests are limited to 16 KiB. Browser origins are allowlisted for the site's
four domains, `claude.ai`, `chatgpt.com`, and `chat.openai.com`. Other origins return
403. Server clients without an Origin header are accepted. Responses are not
cached. No tool can write data or fetch an arbitrary URL.

Example after initialization:

```sh
curl https://n3n.lol/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -H 'MCP-Protocol-Version: 2025-11-25' \
  --data '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_news","arguments":{"from":"2026-12-09","to":"2026-12-09","limit":20}}}'
```

Run `npm test`, `npm run build`, `npm run check:discovery`, and
`npx wrangler deploy --dry-run` before deploying. The existing static asset
fallback and `/api/substack.xml` feed handler are unchanged. The transport follows
the [MCP Streamable HTTP specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
