import {createWorkBudget} from './frame-work.js';

const CELL_SIZE = 64;
const PLAYER_HEIGHT = 3.6;

export async function createReleaseCorridorCollision(catalog, {
  origin,
  isDetailed = () => false,
  isExcluded = () => false,
  yieldWork = createWorkBudget({items: 256, milliseconds: 4}),
} = {}) {
  if (catalog?.version !== 1 || !Array.isArray(catalog.tiles) ||
      origin?.length !== 2 || !origin.every(Number.isFinite)) {
    throw Error('Invalid release corridor collision catalog.');
  }

  const cells = new Map();
  const tileIds = new Set();
  let count = 0;
  for (const tile of catalog.tiles) {
    const {id: tileId, easting, northing, boxes} = tile;
    if (typeof tileId !== 'string' || tileIds.has(tileId) ||
        !Number.isFinite(easting) || !Number.isFinite(northing) || !Array.isArray(boxes)) {
      throw Error('Invalid tile in release corridor collision catalog.');
    }
    tileIds.add(tileId);
    const offsetX = easting - origin[0];
    const offsetZ = origin[1] - northing;
    for (const row of boxes) {
      if (row.length !== 7 || typeof row[0] !== 'string') {
        throw Error('Invalid building in release corridor collision catalog.');
      }
      const [id, localMinX, minY, localMinZ, localMaxX, maxY, localMaxZ] = row;
      const minX = offsetX + localMinX, maxX = offsetX + localMaxX;
      const minZ = offsetZ + localMinZ, maxZ = offsetZ + localMaxZ;
      if (![minX, minY, minZ, maxX, maxY, maxZ].every(Number.isFinite) ||
          minX >= maxX || minY >= maxY || minZ >= maxZ) {
        throw Error('Invalid bounds in release corridor collision catalog.');
      }
      const box = {id, tileId, minX, minY, minZ, maxX, maxY, maxZ};
      for (let x = Math.floor(minX / CELL_SIZE); x <= Math.floor(maxX / CELL_SIZE); x++) {
        for (let z = Math.floor(minZ / CELL_SIZE); z <= Math.floor(maxZ / CELL_SIZE); z++) {
          const key = `${x}:${z}`;
          const bucket = cells.get(key);
          if (bucket) bucket.push(box);
          else cells.set(key, [box]);
        }
      }
      count++;
      await yieldWork();
    }
  }

  // Detailed buildings use their real collision geometry when attached. Edits
  // are checked at query time so destroying a building takes effect immediately.
  function* overlapping(x, z, radius) {
    if (![x, z, radius].every(Number.isFinite) || radius < 0) return;
    for (let column = Math.floor((x - radius) / CELL_SIZE); column <= Math.floor((x + radius) / CELL_SIZE); column++) {
      for (let row = Math.floor((z - radius) / CELL_SIZE); row <= Math.floor((z + radius) / CELL_SIZE); row++) {
        for (const box of cells.get(`${column}:${row}`) || []) {
          if (x > box.minX - radius && x < box.maxX + radius &&
              z > box.minZ - radius && z < box.maxZ + radius &&
              !isDetailed(box.tileId) && !isExcluded(box.id, box.tileId)) yield box;
        }
      }
    }
  }

  return {
    count,
    tileCount: tileIds.size,
    blockedAt(x, y, z, radius = 1.2) {
      for (const box of overlapping(x, z, radius)) {
        if (y + PLAYER_HEIGHT > box.minY && y < box.maxY) return true;
      }
      return false;
    },
    roofAt(x, y, z, radius = 0) {
      let top = -Infinity;
      for (const box of overlapping(x, z, radius)) {
        if (box.maxY <= y && box.maxY > top) top = box.maxY;
      }
      return Number.isFinite(top) ? top : NaN;
    },
  };
}
