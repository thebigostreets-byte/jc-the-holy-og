// These are public files; their original paths and uncompressed bytes stay stable.
export const PACKED_MAIN = {
  '/data/strip-boulevard-roads-v1.json': 'application/json; charset=utf-8',
  '/city-manifest.json': 'application/json; charset=utf-8',
  '/data/world-prepared-v1/index.json': 'application/json; charset=utf-8',
  '/three.module.js': 'text/javascript; charset=utf-8',
  '/device-assets.json': 'application/json; charset=utf-8',
  '/jc-map-game.js': 'text/javascript; charset=utf-8',
  '/device-sw.js': 'text/javascript; charset=utf-8',
  '/data/aerial-terrain-v343.json': 'application/json; charset=utf-8',
  '/jc-npcs.js': 'text/javascript; charset=utf-8',
  '/map-engine-mobile.js': 'text/javascript; charset=utf-8',
  '/data/building-identities.json': 'application/json; charset=utf-8',
  '/data/district-boundaries.json': 'application/json; charset=utf-8',
  '/data/district-destinations.json': 'application/json; charset=utf-8',
};
export const packedPath = path => '/__jc_packed' + path + '.gzpack';
export const packedType = path => PACKED_MAIN[path] || (/^\/data\/(?:district-details|parcel-yards)\/(?:C\d{2}_R\d{2}|manifest)\.json$/.test(path)?'application/json; charset=utf-8':/^\/tiles\/C\d{2}_R\d{2}(?:-blender)?\.glb\.br$/.test(path) ? 'application/octet-stream' : null);
