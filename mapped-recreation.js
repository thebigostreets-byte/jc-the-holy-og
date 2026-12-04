import * as THREE from './three.module.js';

const styles = {
  park: {
    name: 'Mapped park grounds',
    lift: 0.045,
    maxEdge: 38,
    material: { color: 0x527443, transparent: true, opacity: 0.34, depthWrite: false },
  },
  basketball: {
    name: 'Mapped basketball courts',
    lift: 0.10,
    maxEdge: 14,
    material: { color: 0x568073, roughness: 0.91 },
  },
  courtPaint: {
    name: 'Authored basketball court markings',
    lift: 0.135,
    maxEdge: 5,
    material: { color: 0xf4ead6, roughness: 0.8 },
  },
};

let indexPromise;

export async function loadMappedRecreation(tile) {
  indexPromise ??= fetch('./data/mapped-recreation-v1.json', { signal: AbortSignal.timeout(12000) }).then(async (response) => {
    if (!response.ok) {
      throw new Error(`Mapped recreation data returned ${response.status}`);
    }
    const { tiles } = await response.json();
    if (!tiles || typeof tiles !== 'object') {
      throw new Error('Invalid mapped recreation index');
    }
    return tiles;
  }).catch((error) => {
    indexPromise = undefined;
    throw error;
  });
  return (await indexPromise)[tile] ?? null;
}

function withoutClosingPoint(points) {
  const ring = points.map(([x, z]) => new THREE.Vector2(x, z));
  if (ring.length > 1 && ring[0].equals(ring[ring.length - 1])) {
    ring.pop();
  }
  return ring;
}

function appendSubdividedTriangle(positions, a, b, c, sample, style) {
  const longestEdge = Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c));
  const divisions = Math.max(1, Math.min(24, Math.ceil(longestEdge / style.maxEdge)));
  const rowStarts = [];
  const vertices = [];
  for (let i = 0; i <= divisions; i++) {
    rowStarts.push(vertices.length);
    for (let j = 0; j <= divisions - i; j++) {
      const x = a.x + ((b.x - a.x) * i + (c.x - a.x) * j) / divisions;
      const z = a.y + ((b.y - a.y) * i + (c.y - a.y) * j) / divisions;
      const y = sample(x, z);
      vertices.push(Number.isFinite(y) ? [x, y + style.lift, z] : null);
    }
  }
  // The planar triangulation uses [x,z]. Reverse its winding for a Y-up mesh.
  const append = (u, v, w) => {
    if (vertices[u] && vertices[v] && vertices[w]) {
      positions.push(...vertices[u], ...vertices[w], ...vertices[v]);
    }
  };
  for (let i = 0; i < divisions; i++) {
    for (let j = 0; j < divisions - i; j++) {
      const here = rowStarts[i] + j;
      const next = rowStarts[i + 1] + j;
      append(here, next, here + 1);
      if (j + 1 < divisions - i) {
        append(next, next + 1, here + 1);
      }
    }
  }
}

// Mark only near-rectangular mapped courts. The visible paint is generic game
// art within the source footprint; its recorded geography is the polygon.
function appendCourtPaint(positions, ring, sample) {
  if (ring.length !== 4) {
    return;
  }
  const edges = ring.map((point, index) => ring[(index + 1) % 4].clone().sub(point));
  const lengths = edges.map((edge) => edge.length());
  const longest = Math.max(...lengths);
  const shortest = Math.min(...lengths);
  if (longest < 14 || longest > 38 || shortest < 8 || shortest > 22) {
    return;
  }
  for (let i = 0; i < 4; i++) {
    const rightAngleError = Math.abs(edges[i].dot(edges[(i + 1) % 4])) / (lengths[i] * lengths[(i + 1) % 4]);
    if (rightAngleError > 0.15) {
      return;
    }
  }

  // Pull paint away from the boundary and skip short courts' half-court line.
  const center = ring.reduce((sum, point) => sum.add(point), new THREE.Vector2()).multiplyScalar(0.25);
  const corners = ring.map((point) => point.clone().lerp(center, 0.055));
  const segments = corners.map((point, index) => [point, corners[(index + 1) % 4]]);
  if (longest >= 23 && longest > shortest * 1.3) {
    const index = lengths.indexOf(longest);
    segments.push([
      corners[index].clone().lerp(corners[(index + 1) % 4], 0.5),
      corners[(index + 2) % 4].clone().lerp(corners[(index + 3) % 4], 0.5),
    ]);
  }
  for (const [start, end] of segments) {
    const direction = end.clone().sub(start).normalize();
    const halfWidth = new THREE.Vector2(-direction.y, direction.x).multiplyScalar(0.055);
    const a = start.clone().add(halfWidth);
    const b = start.clone().sub(halfWidth);
    const c = end.clone().add(halfWidth);
    const d = end.clone().sub(halfWidth);
    appendSubdividedTriangle(positions, a, b, c, sample, styles.courtPaint);
    appendSubdividedTriangle(positions, b, d, c, sample, styles.courtPaint);
  }
}

export function addMappedRecreation(root, features, sample, { software = false } = {}) {
  const batches = new Map();
  for (const feature of features) {
    const style = styles[feature.kind];
    if (!style) {
      continue;
    }
    if (!batches.has(feature.kind)) {
      batches.set(feature.kind, []);
    }
    const positions = batches.get(feature.kind);
    for (const [outer, ...inner] of feature.polygons) {
      const ring = withoutClosingPoint(outer);
      const holes = inner.map(withoutClosingPoint).filter((hole) => hole.length >= 3);
      if (ring.length < 3) {
        continue;
      }
      // Three's ShapeUtils can mutate rings, so build the index lookup afterward.
      const triangles = THREE.ShapeUtils.triangulateShape(ring, holes);
      const points = ring.concat(...holes);
      if (feature.kind === 'basketball' && !holes.length) {
        if (!batches.has('courtPaint')) {
          batches.set('courtPaint', []);
        }
        appendCourtPaint(batches.get('courtPaint'), ring, sample);
      }
      for (const [a, b, c] of triangles) {
        appendSubdividedTriangle(positions, points[a], points[b], points[c], sample, style);
      }
    }
  }

  for (const [kind, positions] of batches) {
    if (!positions.length) {
      continue;
    }
    const style = styles[kind];
    const material = new THREE.MeshStandardMaterial({
      ...style.material,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const maxValues = software ? 128 * 9 : positions.length;
    for (let offset = 0; offset < positions.length; offset += maxValues) {
      const geometry = new THREE.BufferGeometry();
      const values = software ? positions.slice(offset, offset + maxValues) : positions;
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(values, 3));
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = style.name;
      mesh.receiveShadow = kind === 'basketball';
      mesh.userData = { source: 'OpenStreetMap contributors', kind, surface: 'mapped-recreation' };
      root.add(mesh);
    }
  }
}
