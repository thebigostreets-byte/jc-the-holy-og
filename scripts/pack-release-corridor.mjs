import {readFile, writeFile} from 'node:fs/promises';
import {gunzipSync, gzipSync} from 'node:zlib';
import {CITY_PLAY_ZONES, cityPlayZoneTiles} from '../city-play-zones.js';

const root = new URL('../', import.meta.url);
const {manifest} = JSON.parse(await readFile(new URL('city-manifest.json', root), 'utf8'));
const zone = CITY_PLAY_ZONES.releaseCorridor;
const sections = cityPlayZoneTiles(zone, manifest.sections);
const expectedTiles = (zone.columns[1] - zone.columns[0] + 1) *
  (zone.rows[1] - zone.rows[0] + 1);
if (sections.length !== expectedTiles) throw Error('Release corridor is missing source tiles.');

const tiles = [];
let buildingCount = 0;
for (const section of sections) {
  const path = new URL(`data/city-masks/${section.id}.json.gz`, root);
  const mask = JSON.parse(gunzipSync(await readFile(path)));
  if (mask.v !== 1 || mask.id !== section.id || !Array.isArray(mask.m)) {
    throw Error(`Invalid building mask for ${section.id}.`);
  }
  const boxes = mask.m.map(([
    id, x, y, z, minX, minY, minZ, maxX, maxY, maxZ,
  ]) => {
    const min = [x + minX, y + minY, z + minZ].map(value => Math.floor(value * 100) / 100);
    const max = [x + maxX, y + maxY, z + maxZ].map(value => Math.ceil(value * 100) / 100);
    if (typeof id !== 'string' || ![...min, ...max].every(Number.isFinite) ||
        min.some((value, index) => value >= max[index])) {
      throw Error(`Invalid mask building ${id} in ${section.id}.`);
    }
    return [id, ...min, ...max];
  });
  const [easting, northing] = section.bounds;
  tiles.push({id: section.id, easting, northing, boxes});
  buildingCount += boxes.length;
}

const output = gzipSync(JSON.stringify({version: 1, tiles}), {level: 9});
await writeFile(new URL('data/release-corridor-collision.json.gz', root), output);
console.log(`Packed ${buildingCount.toLocaleString()} building colliders across ${tiles.length} corridor tiles (${output.length.toLocaleString()} bytes).`);
