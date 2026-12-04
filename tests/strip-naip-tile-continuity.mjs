import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const [city, aerial, provenance, worldProvenance, publicAssets, c16Report, extensionReport, reconciliation, edgeReconciliation, edgeAudit, overviewReport] = await Promise.all([
  read('city-manifest.json'), read('data/aerial-terrain-v343.json'),
  read('data/aerial-provenance-v343.json'), read('world/source-provenance.json'),
  read('scripts/public-assets.json'), read('world/quality-reports/ground-imagery-c16r18.json'),
  read('world/quality-reports/ground-imagery-strip-extension.json'),
  read('world/quality-reports/aerial-terrain-corner-reconciliation.json'),
  read('world/quality-reports/aerial-terrain-edge-reconciliation.json'),
  read('world/quality-reports/aerial-terrain-edge-audit.json'),
  read('world/quality-reports/ground-imagery-overview-2024.json')
]);

const added = ['C14_R10','C14_R11','C14_R12','C15_R10','C15_R11','C15_R17','C16_R11','C16_R12','C16_R18','C17_R16','C17_R17'];
const tiles = new Map(aerial.tiles.map(row => [row.id, row]));
const sourceRecords = new Map(provenance.tileRecords.map(row => [row.tile, row]));
const reportRecords = new Map([...c16Report.tiles, ...extensionReport.tiles].map(row => [row.tile, row]));

for (const id of added) {
  const path = `assets/imagery/${id}.jpg`, tile = tiles.get(id), tileRecord = sourceRecords.get(id);
  assert(tile, `${id} must have persistent photographed terrain`);
  assert.equal(city.resources[path], path, `${id} loader mapping must resolve the local image`);
  assert(publicAssets.includes(path), `${id} image must be included in the device package`);
  assert.equal(tile.image, path);
  assert.equal(tile.samples, 21);
  assert.equal(tile.heights.length, 441);
  assert(tile.heights.every(Number.isFinite));
  assert(tileRecord, `${id} requires source provenance`);
  assert.equal(tileRecord.acquisitionDate, '20240516');
  assert.equal(tileRecord.dimensionsPixels.join('x'), '1536x1536');
  assert.equal(tileRecord.elevationGrid.source, 'data/city-terrain-v344.bin');
  assert.match(tileRecord.elevationGrid.method, /not an independent terrain survey/);
  assert.equal(reportRecords.get(id)?.sha256, tileRecord.sha256, `${id} report must use current imagery provenance`);
  const bytes = await readFile(new URL(path, root));
  assert.equal(bytes[0], 0xff);
  assert.equal(bytes[1], 0xd8);
  assert.equal(tileRecord.sha256, createHash('sha256').update(bytes).digest('hex'));
  assert.equal(tileRecord.bytes, bytes.length);
}

let checkedEdges = 0;
for (const tile of aerial.tiles) {
  const column = Number(tile.id.slice(1, 3)), row = Number(tile.id.slice(5, 7)), n = tile.samples;
  for (const [dc, dr, side] of [[1, 0, 'east'], [0, 1, 'north']]) {
    const neighbor = tiles.get(`C${String(column + dc).padStart(2, '0')}_R${String(row + dr).padStart(2, '0')}`);
    if (!neighbor) continue;
    const error = [];
    for (let i = 0; i < n; i++) {
      error.push(side === 'east'
        ? Math.abs(tile.heights[i * n + n - 1] - neighbor.heights[i * n])
        : Math.abs(tile.heights[i] - neighbor.heights[(n - 1) * n + i]));
    }
    assert(Math.max(...error) <= 0.001, `${tile.id}-${neighbor.id} shared boundary must match`);
    checkedEdges++;
  }
}
assert.equal(checkedEdges, 37, 'every adjacent persistent aerial-terrain boundary must be checked');
assert.equal(edgeReconciliation.edgePairCount, 37);
assert.equal(edgeReconciliation.maximumPreRepairDifferenceMetres, 0);
assert.equal(edgeReconciliation.maximumPostRepairDifferenceMetres, 0);
assert.equal(edgeReconciliation.maximumGridCorrectionMetres, 0);
assert(edgeReconciliation.maximumAdjacent50mStepAfterMetres <= edgeReconciliation.maximumAdjacent50mStepBeforeMetres);
assert.equal(edgeAudit.pairCount, 37);
assert.equal(edgeAudit.maximumDifferenceMetres, 0);
assert.equal(edgeAudit.seamFailuresAbove1mm, 0);
assert.equal(reconciliation.changedJunctionCount, 15);
for (const change of reconciliation.changes) {
  assert(change.originalElevationsMetres.length >= 2);
  assert(change.tileCorners.every(id => tiles.has(id)));
}

const rights = worldProvenance.sources.find(row => row.id === 'aerial-naip');
assert(added.every(id => rights.files.includes(`assets/imagery/${id}.jpg`)));
assert.equal(rights.attribution, 'NAIP imagery provided by USDA Farm Service Agency');
assert(added.every(id => rights.tileRecords.some(row => row.tile === id)));
const overviewPath = 'assets/overview.jpg', overviewBytes = await readFile(new URL(overviewPath, root));
assert.equal(city.resources[overviewPath], overviewPath);
assert(publicAssets.includes(overviewPath));
assert.equal(overviewReport.path, overviewPath);
assert.equal(overviewReport.pixels.join('x'), '4096x4096');
assert.equal(overviewReport.patches.length, 36);
assert(overviewReport.patches.every(patch => patch.rasterObjectIds.length <= 20));
assert.deepEqual(overviewReport.acquisitionDates, ['20240516','20240519','20240601','20240928']);
assert.equal(overviewReport.sha256, createHash('sha256').update(overviewBytes).digest('hex'));
assert.equal(overviewReport.bytes, overviewBytes.length);
assert.equal(overviewBytes[0], 0xff);
assert.equal(overviewBytes[1], 0xd8);
assert.match(overviewReport.rightsStatus, /project legal review not completed/);
assert.equal(rights.cityOverview.sha256, overviewReport.sha256);
assert(rights.files.includes(overviewPath));
assert(rights.files.includes('world/quality-reports/ground-imagery-overview-2024.json'));
console.log(`PASS full-city 2024 NAIP overview, ${added.length} high-detail tiles, source hashes, package mappings, provenance and ${checkedEdges} exact adjacent terrain seams`);
