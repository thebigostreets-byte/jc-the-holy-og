// Return unique entries in grid cells overlapped by a world-space rectangle.
// The index can contain an item in several cells; callers receive each item once.
export function queryGridBounds(grid, minX, minZ, maxX, maxZ, cellSize) {
  if (!grid || !(cellSize > 0) || ![minX, minZ, maxX, maxZ].every(Number.isFinite)) return [];
  const left = Math.floor(Math.min(minX, maxX) / cellSize);
  const right = Math.floor(Math.max(minX, maxX) / cellSize);
  const top = Math.floor(Math.min(minZ, maxZ) / cellSize);
  const bottom = Math.floor(Math.max(minZ, maxZ) / cellSize);
  const found = new Set();
  for (let x = left; x <= right; x++) {
    for (let z = top; z <= bottom; z++) {
      for (const item of grid.get(`${x}:${z}`) || []) found.add(item);
    }
  }
  return [...found];
}
