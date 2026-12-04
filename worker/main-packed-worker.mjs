import {packedPath, packedType} from './main-packed-config.mjs';

export async function servePackedMain(request, env) {
  const url = new URL(request.url);
  const type = packedType(url.pathname);
  if (!type) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', {status: 405, headers: {allow: 'GET, HEAD'}});
  if (/^\/tiles\/C\d{2}_R\d{2}(?:-blender)?\.glb\.br$/.test(url.pathname)) {
    const remote = new URL(url.pathname, 'https://jc-holy-og-city-tiles.ill5299.chatgpt.site');
    remote.search = url.search;
    return fetch(new Request(remote, request));
  }
  const target = new URL(packedPath(url.pathname), url.origin);
  const stored = await env.ASSETS.fetch(new Request(target, {method: 'GET', headers: {'accept-encoding': 'identity'}}));
  if (stored.status !== 200 || !stored.body || /text\/html/i.test(stored.headers.get('content-type') || '') || !['', 'identity'].includes((stored.headers.get('content-encoding') || '').toLowerCase())) return new Response('Game asset temporarily unavailable.', {status: 502, headers: {'cache-control': 'no-store'}});
  const headers = {'content-type': type, 'cache-control': 'no-cache, must-revalidate'};
  if (request.method === 'HEAD') return new Response(null, {headers});
  return new Response(stored.body.pipeThrough(new DecompressionStream('gzip')), {headers});
}
