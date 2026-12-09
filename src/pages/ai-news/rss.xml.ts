import type { APIRoute } from "astro";
import { stories, storyPath } from "../../lib/ai-news";
const xml = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
export const GET: APIRoute = ({ site }) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>AI News Weekly — Neha Nupoor</title><link>https://n3n.lol/ai-news/</link><description>Source-linked notes on AI models, tools and research.</description><language>en</language><atom:link href="https://n3n.lol/ai-news/rss.xml" rel="self" type="application/rss+xml"/>${[
      ...stories,
    ]
      .sort(
        (a, b) =>
          b.publishedDate.localeCompare(a.publishedDate) ||
          b.coveredDates[0].localeCompare(a.coveredDates[0]),
      )
      .slice(0, 50)
      .map((s) => {
        const url = new URL(storyPath(s), site).href;
        return `<item><title>${xml(s.title)}</title><link>${xml(url)}</link><guid isPermaLink="true">${xml(url)}</guid><pubDate>${new Date(s.publishedDate + "T12:00:00-08:00").toUTCString()}</pubDate><description>${xml(s.summary)}</description></item>`;
      })
      .join("")}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
