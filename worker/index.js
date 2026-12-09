import {handleRequest} from './feed.js';
import {handleMcp} from './mcp.js';

// /mcp is public and unauthenticated, so each IP gets MCP_LIMITER's budget (60 requests a minute, wrangler.jsonc).
async function mcp(request, env) {
  if (env.MCP_LIMITER) {
    const key = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (!(await env.MCP_LIMITER.limit({key})).success) {
      return new Response(JSON.stringify({jsonrpc: '2.0', id: null, error: {code: -32000, message: 'Rate limit exceeded: 60 requests a minute. Retry shortly.'}}),
        {status: 429, headers: {'Content-Type': 'application/json', 'Retry-After': '60', 'Cache-Control': 'no-store'}});
    }
  }
  const response = await handleMcp(request);
  const headers = new Headers(response.headers);
  headers.set('X-MCP-Rate-Limit', env.MCP_LIMITER ? '60/min per IP' : 'off');  // shows the binding reached production
  return new Response(response.body, {status: response.status, statusText: response.statusText, headers});
}

export default {fetch: (request, env, ctx) => new URL(request.url).pathname === '/mcp'
  ? mcp(request, env) : handleRequest(request, env, ctx)};
