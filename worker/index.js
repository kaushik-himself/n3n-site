import {handleRequest} from './feed.js';
import {handleMcp} from './mcp.js';

export default {fetch: (request, env, ctx) => new URL(request.url).pathname === '/mcp'
  ? handleMcp(request) : handleRequest(request, env, ctx)};
