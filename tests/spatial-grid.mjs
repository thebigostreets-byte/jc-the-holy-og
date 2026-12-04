import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {queryGridBounds} from '../spatial-grid.js';

const cellSize = 64, grid = new Map(), boxes = [];
const add = (id, minX, minZ, maxX, maxZ) => {
  const box = {id, min:{x:minX,z:minZ}, max:{x:maxX,z:maxZ}};
  boxes.push(box);
  for (let x=Math.floor((minX-2)/cellSize);x<=Math.floor((maxX+2)/cellSize);x++)
    for (let z=Math.floor((minZ-2)/cellSize);z<=Math.floor((maxZ+2)/cellSize);z++) {
      const key=`${x}:${z}`;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(box);
    }
};

// Dense local fixtures include cell edges, tile edges, multi-cell buildings,
// and a large distant population that the minimap should never inspect.
for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
  const x=i*64+62,z=j*64+1;
  add(`local-${i}-${j}`,x,z,x+18,z+27);
}
for(let i=0;i<5000;i++)add(`far-${i}`,2000+i*13,3000,2008+i*13,3020);

const center={x:0,z:0},halfRange=150,size=180,scale=size/(2*halfRange),padding=20/scale;
const candidates=queryGridBounds(grid,center.x-halfRange-padding,center.z-halfRange-padding,center.x+halfRange+padding,center.z+halfRange+padding,cellSize);
const screenVisible=box=>{
  const x=(box.min.x+box.max.x)/2,z=(box.min.z+box.max.z)/2;
  const px=size/2+x*scale,py=size/2+z*scale;
  return px>=-20&&px<=size+20&&py>=-20&&py<=size+20;
};
const expected=boxes.filter(screenVisible).map(box=>box.id).sort();
const actual=candidates.filter(screenVisible).map(box=>box.id).sort();
assert.deepEqual(actual,expected,'spatial minimap lookup must match the full scan, including cell boundaries');
assert.equal(new Set(candidates).size,candidates.length,'boxes repeated across cells are deduplicated');
assert.ok(candidates.length<100,`local query bounded to nearby cells (${candidates.length} candidates)`);
assert.ok(candidates.length<boxes.length/20,'minimap candidate count does not scale with the full loaded city');

const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
const minimap=source.slice(source.indexOf('function updateMinimap('),source.indexOf('\nfunction ',source.indexOf('function updateMinimap(')+10));
assert.match(minimap,/queryGridBounds\(collisionCells/,'minimap must use the spatial grid rather than scan all loaded footprints');
const traffic=readFileSync(new URL('../city-traffic.js',import.meta.url),'utf8');
const transforms=traffic.slice(traffic.indexOf('function put('),traffic.indexOf('function add('));
assert.doesNotMatch(transforms,/new THREE\.Vector3\(0,0,1\)/,'traffic transform hot paths reuse their axle vector');
console.log(`PASS: minimap matches full-scan visibility with ${candidates.length}/${boxes.length} spatial candidates; traffic transforms allocate no temporary axle vectors.`);
