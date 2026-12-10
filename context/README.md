# n3n-site: project context

Read this folder before touching the site. It holds what the code can't tell you: what words mean, why things are the way they are, and what went wrong.

**What it is.** The n3n.lol website: an Astro static site served by the Cloudflare Worker `n3n-site`. One deployment answers on n3n.lol (canonical), www.n3n.lol, nehanupoor.com and www.nehanupoor.com. It has a desktop-style personal site (Home, Writing, Reading Room, Agents & Skills), the AI news section at `/ai-news/`, public `/privacy/` and `/terms/` pages, and a public read-only MCP connector at `/mcp`.

**Status (2026-12-10): active.** Last merge PR #19 (2026-12-09). AI news is published daily (after the newsletter archive merge) and weekly (Codex job, Monday 10:00 Pacific). `/mcp` is live with its rate limiter.

| File | Read it when |
|---|---|
| `glossary.md` | a site word (edition, coverage date, highlight, editorial copy…) is unclear |
| `features.md` | you need to know what the site does, with flowcharts for publishing |
| `architecture.md` | you change code or deploy: files, data, request path, checks |
| `decisions.md` | you wonder why something is the way it is |
| `memory.md` | before publishing or deploying: lessons and gotchas |

Sources this folder summarises: `README.md`, `docs/mcp.md`, `docs/desktop-release-2026-11-03.md`, `docs/verification/`, `content/log.md`, `content/decisions.md`, `git log` and the code. The long-form rules stay in `README.md`; this folder points to them rather than repeating them.
