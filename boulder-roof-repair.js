// One Sam's Town tower in the mapped Boulder Highway source has a gabled
// wall shell but no roof primitive. Close the two missing gable ends using
// their own source vertices so the repair follows the mapped roofline.
export const BOULDER_ROOF_GAP_BUILDINGS = Object.freeze({
  'NGA14-364698': 'C25_R14',
});

function uniquePoints(points) {
  const result = new Map();
  for (const point of points) {
    if (!point.every(Number.isFinite)) continue;
    const key = point.map(value => Math.round(value * 100) / 100).join(':');
    if (!result.has(key)) result.set(key, point);
  }
  return [...result.values()];
}

export function boulderRoofGapTriangles(buildingId, points) {
  if (!Object.hasOwn(BOULDER_ROOF_GAP_BUILDINGS, buildingId)) return [];
  const vertices = uniquePoints(points);
  if (vertices.length < 6) return [];
  const maxY = Math.max(...vertices.map(point => point[1]));
  const ridge = vertices.filter(point => maxY - point[1] <= .08);
  if (ridge.length !== 2) return [];

  const lowerLevels = [...new Set(vertices.map(point => point[1]))]
    .filter(y => y < maxY - .08 && maxY - y <= 12)
    .sort((a, b) => b - a);
  const eaveY = lowerLevels.find(y => vertices.filter(point => Math.abs(point[1] - y) <= .08).length >= 4);
  if (!Number.isFinite(eaveY)) return [];
  const eaves = vertices.filter(point => Math.abs(point[1] - eaveY) <= .08);
  if (eaves.length !== 4) return [];

  const triangles = [];
  for (const peak of ridge) {
    const nearest = [...eaves].sort((a, b) =>
      Math.hypot(a[0] - peak[0], a[2] - peak[2]) - Math.hypot(b[0] - peak[0], b[2] - peak[2])
    ).slice(0, 2);
    if (nearest.length !== 2) return [];
    triangles.push([peak, ...nearest]);
  }
  return triangles;
}

export function makeBoulderRoofGapCap(THREE, buildingId, points, material=null) {
  const triangles = boulderRoofGapTriangles(buildingId, points);
  if (!triangles.length) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(
    triangles.flatMap(triangle => triangle.flatMap(point => [point[0], point[1] + .012, point[2]])), 3
  ));
  geometry.computeVertexNormals();
  const capMaterial = new THREE.MeshStandardMaterial({
    name: 'Boulder Highway mapped gable closure _walls',
    color: material?.color || 0xb7aa97,
    roughness: .94,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  capMaterial.userData.original = {
    color: capMaterial.color.clone(),
    map: null,
    bumpMap: null,
    roughness: capMaterial.roughness,
  };
  const cap = new THREE.Mesh(geometry, capMaterial);
  cap.name = "Sam's Town tower mapped roof closure";
  cap.userData = { boulderRoofGapRepair: true, buildingId, source: 'C25_R14 mapped wall shell' };
  return cap;
}

export function repairBoulderRoofGap(THREE, building) {
  const tile = BOULDER_ROOF_GAP_BUILDINGS[building?.userData?.buildingId];
  if (!tile || building.userData.boulderRoofGapRepaired) return false;
  const wallMeshes = building.children.filter(child => child.isMesh && child.material?.name?.endsWith('_walls'));
  const points = [];
  for (const mesh of wallMeshes) {
    const position = mesh.geometry?.getAttribute('position');
    if (!position) continue;
    for (let index = 0; index < position.count; index++) {
      points.push([position.getX(index), position.getY(index), position.getZ(index)]);
    }
  }
  const material = wallMeshes[0]?.material;
  const cap = makeBoulderRoofGapCap(THREE, building.userData.buildingId, points, material);
  if (!cap) return false;
  building.add(cap);
  building.userData.boulderRoofGapRepaired = true;
  return true;
}
