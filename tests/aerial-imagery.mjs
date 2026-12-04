import assert from 'node:assert/strict';
import {aerialTileBounds,aerialServiceUrl,AERIAL_IMAGE_SIZE} from '../worker/aerial-imagery.js';

assert.deepEqual(aerialTileBounds('C15_R14'),[663949.782,3997561.814,664949.782,3998561.814]);
assert.deepEqual(aerialTileBounds('C00_R00'),[648949.782,3983561.814,649949.782,3984561.814]);
assert.deepEqual(aerialTileBounds('C34_R34'),[682949.782,4017561.814,683949.782,4018561.814]);
for(const id of ['', '../C15_R14','C35_R00','C00_R35','C100_R01'])assert.equal(aerialTileBounds(id),null,`${id} cannot escape the bounded Las Vegas imagery area`);
const url=aerialServiceUrl('C16_R15');assert.equal(url.hostname,'apps.geo.fpac.usda.gov');assert.equal(url.searchParams.get('f'),'image');assert.equal(url.searchParams.get('format'),'jpg');assert.equal(url.searchParams.get('bboxSR'),'32611');assert.equal(url.searchParams.get('imageSR'),'32611');assert.equal(url.searchParams.get('size'),`${AERIAL_IMAGE_SIZE},${AERIAL_IMAGE_SIZE}`);assert.equal(url.searchParams.get('bbox'),aerialTileBounds('C16_R15').join(','));assert.equal(aerialServiceUrl('C35_R15'),null);
console.log('PASS: per-area USDA aerial URLs use the correct bounded 1 km Las Vegas tiles and image dimensions.');
