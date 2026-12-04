// Optional review of source-backed pipeline outputs. Preview assets never
// replace the city's surveyed geometry, appearance choices, or collision data.
const ASSET_ROOT = new URL('./generated-assets/pipeline-v1/', import.meta.url);
const MANIFEST_URL = new URL('manifest.json', ASSET_ROOT);
const BUILDING_ID = /^NGA14-\d+$/;
const TILE_ID = /^C\d{2}_R\d{2}$/;
const SHA256 = /^[a-f0-9]{64}$/i;
const SAFE_PATH = /^(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|glb)$/;
const TYPES = new Set(['facade_preview_webp', 'collider_preview_glb']);
let pending;

export function pipelinePreviewEnabled() {
  return new URLSearchParams(globalThis.location?.search || '').get('pipelinePreview') === '1';
}

export function loadPipelinePreviewManifest() {
  if (!pipelinePreviewEnabled()) return Promise.resolve(new Map());
  return pending ||= fetch(MANIFEST_URL, {cache: 'no-store', signal: AbortSignal.timeout(6000)})
    .then(response => {
      if (!response.ok) throw Error(`Pipeline preview manifest HTTP ${response.status}`);
      return response.json();
    })
    .then(data => {
      if (data?.schemaVersion !== 1 || data.stage !== 'preview' || !Array.isArray(data.assets)) {
        throw Error('Unsupported pipeline preview manifest');
      }
      const byBuilding = new Map();
      for (const source of data.assets) {
        if (!BUILDING_ID.test(source?.buildingId) || !TILE_ID.test(source?.tileId) ||
            !TYPES.has(source?.type) || !SAFE_PATH.test(source?.path) ||
            !SHA256.test(source?.sha256) || source.stage !== 'preview' ||
            source.qaStatus !== 'awaiting_qa') continue;
        const extension = source.type === 'facade_preview_webp' ? '.webp' : '.glb';
        if (!source.path.endsWith(extension)) continue;
        const url = new URL(source.path, ASSET_ROOT);
        if (url.origin !== ASSET_ROOT.origin || !url.pathname.startsWith(ASSET_ROOT.pathname)) continue;
        const key = `${source.tileId}:${source.buildingId}`;
        const pair = byBuilding.get(key) || {};
        if (source.type === 'facade_preview_webp' && !pair.facade) pair.facade = {...source, url: url.href};
        if (source.type === 'collider_preview_glb' && !pair.collider) pair.collider = {...source, url: url.href};
        byBuilding.set(key, pair);
      }
      return byBuilding;
    })
    .catch(error => {
      console.warn('Pipeline preview unavailable:', error.message);
      return new Map();
    });
}

export function findPipelinePreview(manifest, buildingId, tileId) {
  return manifest.get(`${tileId}:${buildingId}`) || null;
}

// Check the packaged bytes against the producer's hash before displaying an image.
export async function verifiedPreviewImageUrl(asset) {
  if (!asset || asset.type !== 'facade_preview_webp' || !globalThis.crypto?.subtle) {
    throw Error('Image integrity check unavailable');
  }
  const response = await fetch(asset.url, {signal: AbortSignal.timeout(8000)});
  if (!response.ok) throw Error(`Preview image HTTP ${response.status}`);
  const bytes = await response.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  if (actual !== asset.sha256.toLowerCase()) throw Error('Preview image hash mismatch');
  return URL.createObjectURL(new Blob([bytes], {type: 'image/webp'}));
}
