// Import this in the main Worker and pass the fixed shard origin and ID set.
// Client-visible paths stay same-origin, so offline caching and hashes continue
// to describe the exact bytes produced by the game build.
const PATH = /^\/data\/world-prepared-v1\/(C\d{2}_R\d{2}\.bin\.gz)$/;
export async function servePreparedShard(request, {origin, files, fetchImpl = fetch}) {
  const input = new URL(request.url);
  const match = PATH.exec(input.pathname);
  if (!match || !files.has(match[1])) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', {status: 405, headers: {allow: 'GET, HEAD'}});
  }
  const base = new URL(origin);
  if (base.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' || base.search || base.hash) {
    throw new Error('The prepared-world shard must use a fixed HTTPS origin.');
  }
  const destination = new URL(input.pathname, base);
  const headers = new Headers();
  for (const name of ['range', 'if-range', 'if-none-match', 'if-modified-since']) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  try {
    const response = await fetchImpl(new Request(destination, {method: request.method, headers, redirect: 'manual'}));
    // A shard returning a login page, redirect, or SPA fallback is not data.
    if (![200, 206, 304, 416].includes(response.status) ||
        /text\/html/i.test(response.headers.get('content-type') || '')) {
      return new Response('Prepared world data is temporarily unavailable.', {status: 502, headers: {'cache-control': 'no-store'}});
    }
    return response;
  } catch {
    return new Response('Prepared world data is temporarily unavailable.', {status: 502, headers: {'cache-control': 'no-store'}});
  }
}
