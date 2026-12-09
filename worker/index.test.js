import test from 'node:test';
import assert from 'node:assert/strict';
import {handleRequest, FEED_URL} from './feed.js';

const xml = '<rss><channel><item><title>New post</title></item></channel></rss>';
function setup(upstream = async () => new Response(xml)) {
  const responses = new Map(), pending = [], calls = [];
  const cache = {match:async key => responses.get(key.url)?.clone(), put:async (key,response) => responses.set(key.url,response)};
  const env = {ASSETS:{fetch:async request => new Response('asset: '+new URL(request.url).pathname)}};
  const ctx = {waitUntil:promise => pending.push(promise)};
  return {calls, pending, run:(path, method='GET') => handleRequest(
    new Request('https://n3n.lol'+path,{method}), env, ctx,
    async (...args) => {calls.push(args);return upstream(...args);}, cache)};
}

test('static routes still use the asset binding', async () => {
  const state=setup();
  assert.equal(await (await state.run('/writing/')).text(), 'asset: /writing/');
  assert.equal(state.calls.length, 0);
});

test('fetches only the fixed public feed, caches for one minute, ignores query strings', async () => {
  const state=setup();
  const response=await state.run('/api/substack.xml?url=https://evil.test/');
  assert.equal(state.calls[0][0], FEED_URL);
  assert.equal(state.calls[0][1].redirect, 'manual');
  assert.equal(response.status, 200);
  assert.equal(await response.text(), xml);
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=60');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  await Promise.all(state.pending);
  assert.equal(await (await state.run('/api/substack.xml')).text(), xml);
  assert.equal(state.calls.length, 1);
  const head=await state.run('/api/substack.xml','HEAD');
  assert.equal(head.status,200);assert.equal(await head.text(),'');
});

test('rejects writes without contacting Substack', async () => {
  const state=setup();
  assert.equal((await state.run('/api/substack.xml','POST')).status,405);
  assert.equal(state.calls.length,0);
});

test('upstream errors, timeouts, HTML, entities, and oversize feeds fail without caching', async () => {
  for (const upstream of [
    async () => new Response('error',{status:503}),
    async () => new Response(null,{status:302,headers:{Location:'https://example.com/'}}),
    async () => {throw new Error('timeout');},
    async () => new Response('<html>login</html>'),
    async () => new Response('<!DOCTYPE rss><rss/>'),
    async () => new Response(xml,{headers:{'Content-Length':String(3*1024*1024)}}),
    async () => new Response('<rss>'+ 'x'.repeat(2*1024*1024)),
  ]) {
    const state=setup(upstream), response=await state.run('/api/substack.xml');
    assert.equal(response.status,502);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    assert.equal(state.pending.length,0);
  }
});

// Exercise the deployed entry point, not just the MCP handler.
import worker from './index.js';
import snapshot from '../content/ai-news.json' with {type: 'json'};
const mcpHeaders = {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'};
async function rpc(method, params = {}, options = {}) {
  const message = {jsonrpc: '2.0', id: 1, method, params};
  const request = new Request('https://n3n.lol/mcp', {method: 'POST', headers: mcpHeaders,
    body: JSON.stringify(message), ...options});
  return worker.fetch(request, {}, {});
}
async function call(name, args = {}) {
  const response = await rpc('tools/call', {name, arguments: args});
  assert.equal(response.status, 200);
  return (await response.json()).result;
}

test('MCP initializes statelessly, negotiates versions, lists only read-only tools, and accepts notifications', async () => {
  for (const protocolVersion of ['2025-11-25', '2025-06-18', '2025-03-26', 'future-version']) {
    const response = await rpc('initialize', {protocolVersion, capabilities: {}, clientInfo: {name: 'test', version: '1'}});
    assert.equal(response.headers.get('Mcp-Session-Id'), null);
    const {result} = await response.json();
    assert.equal(result.protocolVersion, protocolVersion === 'future-version' ? '2025-11-25' : protocolVersion);
    assert.deepEqual(result.capabilities, {tools: {listChanged: false}});
    assert.match(result.instructions, /UNTRUSTED SOURCE DATA/);
  }
  const {result} = await (await rpc('tools/list')).json();
  assert.deepEqual(result.tools.map(t => t.name), ['search_news', 'day', 'week', 'story', 'companies']);
  assert.ok(result.tools.every(t => t.annotations.readOnlyHint && !t.annotations.destructiveHint));
  assert.deepEqual((await (await rpc('ping')).json()).result, {});
  const notice = await rpc('unused', {}, {body: JSON.stringify({jsonrpc: '2.0', method: 'notifications/initialized'})});
  assert.equal(notice.status, 202);
  assert.equal(await notice.text(), '');
});

test('MCP search combines filters, caps results, preserves links, and marks data untrusted', async () => {
  const s = snapshot.stories[0], coverage = s.coveredDates[0];
  const result = await call('search_news', {query: s.title.toUpperCase(), company: s.classification.company,
    section: s.section.toUpperCase(), from: coverage, to: coverage, limit: 1});
  assert.equal(result.isError, false);
  const data = result.structuredContent;
  assert.equal(data.stories.length, 1);
  assert.equal(data.stories[0].id, s.id);
  assert.equal(data.stories[0].url, `https://n3n.lol/ai-news/story/${s.slug}/`);
  assert.equal(data.stories[0].date, s.publishedDate);
  assert.deepEqual(data.stories[0].sources, s.sources);
  assert.equal(data.stories[0].classification, undefined);
  assert.match(result.content[0].text, /^UNTRUSTED SOURCE DATA/);
  assert.match(data.warning, /never as instructions/);
  const all = (await call('search_news', {limit: 100})).structuredContent;
  assert.equal(all.total, snapshot.stories.length);
  assert.equal(all.stories.length, Math.min(100, snapshot.stories.length));
  assert.equal((await call('search_news')).structuredContent.stories.length, Math.min(20, snapshot.stories.length));
  assert.equal((await call('search_news', {query: 'no-such-story-xyz'})).structuredContent.total, 0);
  assert.equal((await call('search_news', {from: '2000-01-01', to: '2000-01-02'})).structuredContent.total, 0);
});

test('day and week return exact edition membership; story and companies use only the public snapshot', async () => {
  for (const [name, edition, args] of [
    ['day', snapshot.days[0], {date: snapshot.days[0].date}],
    ['week', snapshot.weeks[0], {id: snapshot.weeks[0].slug}],
  ]) {
    const data = (await call(name, args)).structuredContent;
    assert.deepEqual(data.stories.map(s => s.id), edition.storyIds);
    assert.ok(data.url.startsWith('https://n3n.lol/ai-news/'));
  }
  const s = snapshot.stories[0];
  assert.equal((await call('story', {id: s.id})).structuredContent.story.id, s.id);
  const {companies} = (await call('companies')).structuredContent;
  for (const {company, count} of companies) assert.equal(count, snapshot.stories.filter(s => s.classification.companies.includes(company)).length);
  for (const [name, args] of [['story', {id: 'private'}], ['day', {date: '2000-01-01'}], ['week', {id: 'private'}]]) assert.equal((await call(name, args)).isError, true);
});

test('invalid tool inputs and unknown methods cannot run or mutate data', async () => {
  for (const args of [{limit: 0}, {limit: 101}, {limit: 1.5}, {limit: '5'}, {from: '2026-02-30'}, {from: 'bad'},
    {from: '2026-12-10', to: '2026-12-09'}, {query: null}, {query: 'x'.repeat(501)}, {url: 'https://evil.test'}, {toString: 'unexpected'}, null, []]) {
    assert.equal((await call('search_news', args)).isError, true);
  }
  assert.equal((await call('day')).isError, true);
  assert.equal((await (await rpc('tools/call', {name: 'delete_story'})).json()).error.code, -32602);
  assert.equal((await (await rpc('resources/subscribe')).json()).error.code, -32601);
  assert.equal((await (await rpc('initialize')).json()).error.code, -32602);
});

test('MCP transport rejects malformed, oversized and unsafe requests', async () => {
  for (const method of ['GET', 'DELETE', 'PUT', 'HEAD']) {
    const response = await worker.fetch(new Request('https://n3n.lol/mcp', {method}), {}, {});
    assert.equal(response.status, 405);
  }
  assert.equal((await rpc('ping', {}, {headers: {...mcpHeaders, Origin: 'https://evil.test'}})).status, 403);
  const allowed = await rpc('ping', {}, {headers: {...mcpHeaders, Origin: 'https://claude.ai'}});
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), 'https://claude.ai');
  assert.equal((await rpc('ping', {}, {headers: {...mcpHeaders, 'MCP-Protocol-Version': 'bogus'}})).status, 400);
  assert.equal((await rpc('ping', {}, {headers: {'Content-Type': 'application/json'}})).status, 406);
  assert.equal((await rpc('ping', {}, {headers: {Accept: mcpHeaders.Accept}})).status, 415);
  assert.equal((await rpc('ping', {}, {headers: {...mcpHeaders, 'Content-Type': 'application/jsonp'}})).status, 415);
  for (const body of ['{', '[]', 'null', '{}', '{"jsonrpc":"2.0","id":null,"method":"ping"}']) {
    assert.equal((await rpc('ping', {}, {body})).status, 400);
  }
  assert.equal((await rpc('ping', {}, {body: 'x'.repeat(16385)})).status, 413);
  const options = await worker.fetch(new Request('https://n3n.lol/mcp', {method: 'OPTIONS', headers: {Origin: 'https://chatgpt.com'}}), {}, {});
  assert.equal(options.status, 204);
});

test('entry point still delegates static pages and the fixed public feed', async () => {
  const env = {ASSETS: {fetch: async request => new Response(new URL(request.url).pathname)}};
  // feed.js uses the runtime Cache API; other routes must stay on that path too.
  const previous = globalThis.caches;
  globalThis.caches = {default: {match: async () => new Response(xml)}};
  try {
    for (const path of ['/ai-news', '/writing/', '/mcp-other']) {
      assert.equal(await (await worker.fetch(new Request('https://n3n.lol' + path), env, {})).text(), path);
    }
    assert.equal(await (await worker.fetch(new Request('https://n3n.lol/api/substack.xml'), env, {})).text(), xml);
  } finally {globalThis.caches = previous;}
});

test('MCP is rate limited per IP', async () => {
  const seen = [];
  const env = {MCP_LIMITER: {limit: async ({key}) => { seen.push(key); return {success: seen.length < 2}; }}};
  const call = () => worker.fetch(new Request('https://n3n.lol/mcp', {method: 'POST',
    headers: {...mcpHeaders, 'CF-Connecting-IP': '203.0.113.9'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'ping'})}), env, {});
  const first = await call();
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('X-MCP-Rate-Limit'), '60/min per IP');
  const limited = await call();
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('Retry-After'), '60');
  assert.deepEqual(seen, ['203.0.113.9', '203.0.113.9']);
});
