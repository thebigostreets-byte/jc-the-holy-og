import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deriveStripRoadData,buildMetricRoadGeometry,roadCrossSection,dashIntervals,createStripTerrainSampler,isStripBoulevard} from '../strip-road-layout.js';
const row=(id,points,name='S Las Vegas Blvd')=>({id,name,kind:'MAJOR STREET',points});
const first=row(1,[[664440,3998000],[664440,3998100]]),second=row(2,[[664440,3998200],[664440,3998100]]);
assert(isStripBoulevard(first));assert(!isStripBoulevard(row(3,first.points,'W Flamingo Rd')));
assert(!isStripBoulevard(row(4,[[664440,4018000],[664440,4018100]])),'other Las Vegas Boulevard sections outside the Strip remain ordinary city roads');
const chain=deriveStripRoadData([['A',[first]],['B',[second]]]);
assert.equal(chain.chains,1);assert.equal(chain.lengthMetres,200);
const a=chain.tiles[0].roads[0],b=chain.tiles[1].roads[0];assert.equal(a.chainage+a.chainageDirection*a.length,b.chainage+b.chainageDirection*b.length,'oppositely directed source records share the same chainage at the tile seam');
assert.equal(b.chainageDirection,-1);
const intervals=dashIntervals(8,20),reverse=dashIntervals(20,8);
const paintLength=list=>list.reduce((n,[a,b])=>n+(b-a)*12,0);assert(Math.abs(paintLength(intervals)-5.6)<1e-8);assert(Math.abs(paintLength(intervals)-paintLength(reverse))<1e-8,'dash lengths are independent of source direction');
assert.deepEqual(dashIntervals(0,0),[]);assert.deepEqual(dashIntervals(NaN,2),[]);
const bytes=new Uint8Array(24),view=new DataView(bytes.buffer);view.setUint32(0,0x4754434a,true);view.setUint32(4,1,true);view.setUint32(8,2,true);view.setUint32(12,1,true);[0,10,20,60].forEach((v,i)=>view.setInt16(16+i*2,v,true));
const options={origin:[0,0],bounds:[0,0,100,100]};
const coarse=createStripTerrainSampler(bytes,{tiles:[]},options);
assert.equal(coarse(50,-50),15,'persistent roads follow the actual source grid diagonal');assert.equal(coarse(75,-75),37.5);assert(Number.isNaN(coarse(101,-50)));
const aerial={tiles:[{bounds:[0,0,100,100],samples:2,xs:[0,100],zs:[0,-100],heights:[100,110,120,160]}]};
assert.equal(createStripTerrainSampler(bytes,aerial,options)(50,-50),115,'packaged higher-resolution aerial terrain replaces the coarse height source');
assert.throws(()=>createStripTerrainSampler(new Uint8Array(16),aerial,options),/terrain source/);
const profile=roadCrossSection(first,3998000);assert(profile.width>40&&profile.sidewalk>=6);
const geometry=await buildMetricRoadGeometry([first],()=>10,{origin:[664440,3998000],yieldEvery:0});
assert.equal(geometry.layers.length,6);for(const layer of geometry.layers){assert.equal(layer.positions.length/3,layer.uv.length/2);assert(Array.from(layer.positions).every(Number.isFinite));}
assert(geometry.layers[4].positions.length>0,'boulevard curbs have physical volume');
const heights=Array.from(geometry.layers[4].positions).filter((_,i)=>i%3===1);assert(Math.abs(Math.max(...heights)-10.28)<1e-5);assert(Math.abs(Math.min(...heights)-10.1)<1e-5);
const curbLayer=geometry.layers[4];let verticalUVs=0;for(let i=0;i<curbLayer.positions.length/3;i+=3){const ys=[0,1,2].map(n=>curbLayer.positions[(i+n)*3+1]);if(Math.max(...ys)-Math.min(...ys)<.17)continue;const uv=[0,1,2].map(n=>[curbLayer.uv[(i+n)*2],curbLayer.uv[(i+n)*2+1]]),area=Math.abs((uv[1][0]-uv[0][0])*(uv[2][1]-uv[0][1])-(uv[2][0]-uv[0][0])*(uv[1][1]-uv[0][1]));assert(area>1e-9,'vertical curb faces keep noncollapsed metric texture coordinates');verticalUVs++;}assert(verticalUVs>0);
const crossing=row(5,[[664440,3998100],[664540,3998100]],'E Test Ave');
const junction=await buildMetricRoadGeometry([first],()=>10,{origin:[664440,3998000],yieldEvery:0,junctionRecords:[first,crossing]});
const endZ=Math.min(...Array.from(junction.layers[4].positions).filter((_,i)=>i%3===2));
assert(endZ> -90,'curbs and sidewalks leave the mapped crossroad open');assert.equal(Math.min(...Array.from(junction.layers[0].positions).filter((_,i)=>i%3===2)),-100,'the carriageway continues through the junction');
const published=JSON.parse(readFileSync(new URL('../data/strip-boulevard-roads-v1.json',import.meta.url),'utf8'));
assert.equal(published.chains,1,'all packaged Strip boulevard records form one connected route');assert(published.lengthMetres>8500);assert(published.tiles.length>=10);
const actualTerrain=readFileSync(new URL('../data/city-terrain-v344.bin',import.meta.url)),actualAerial=JSON.parse(readFileSync(new URL('../data/aerial-terrain-v343.json',import.meta.url),'utf8')),actualSample=createStripTerrainSampler(actualTerrain,actualAerial);
const full=await buildMetricRoadGeometry(published.tiles.flatMap(t=>t.roads),actualSample,{origin:[666449.782,4001061.814],yieldEvery:0,junctionRecords:published.tiles.flatMap(t=>t.roads.concat(t.junctionRecords||[]))});
assert(full.stripMetres>8500);for(const layer of full.layers)assert(Array.from(layer.positions).every(Number.isFinite));
console.log('PASS full Strip paving: connected source route, reverse-chainage dashes, exact terrain triangles, metric carriageways/sidewalks, raised curbs and open junctions');

import * as THREE from '../three.module.js';
import {createRoadNetwork} from '../city-roads.js';
const previous={fetch:globalThis.fetch,window:globalThis.window,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval};
globalThis.window=new EventTarget();globalThis.setInterval=()=>1;globalThis.clearInterval=()=>{};
globalThis.fetch=async url=>{
 if(String(url).includes('parking-network'))return {ok:true,json:async()=>({tiles:[]})};
 const source=readFileSync(new URL('../'+String(url).replace(/^\.\//,''),import.meta.url));
 return {ok:true,arrayBuffer:async()=>source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength)};
};
let network;
try{
 const game={scene:new THREE.Scene(),loaded:new Map(),origin:[666449.782,4001061.814]};
 network=createRoadNetwork(game,{loadStripSources:()=>({data:published,terrain:actualTerrain,aerial:actualAerial})});await network.ready;
 assert.equal(network.stats().stripTiles,published.tiles.length);assert.equal(network.stats().renderedStripTiles,published.tiles.length);assert.equal(network.stats().persistentTiles,published.tiles.length,'every sourced Strip tile renders before a detailed tile is loaded');
 assert(network.stats().stripMetres>8500);assert.equal(network.stats().stripError,null);
 const initialY=network.sample(-2005,3070);assert(initialY>140&&initialY<150);
 const group=new THREE.Group(),ground=new THREE.Group();ground.name='ground_inferred';
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-3000,400,2000,-1000,400,2000,-3000,400,4000,-1000,400,4000],3));const surface=new THREE.MeshBasicMaterial();ground.add(new THREE.Mesh(g,surface));group.add(ground);
 game.loaded.set('C15_R14',group);await network.sync();
 assert.equal(network.stats().persistentTiles,published.tiles.length-1);assert(network.sample(-2005,3070)>400,'detailed source terrain replaces the fallback ground height');
 const near=game.scene.children.find(root=>root.name==='Mapped roads C15_R14');assert(near&&!near.userData.persistentStripRoads);
 assert(near.children.some(mesh=>mesh.geometry.getAttribute('position').getY(0)>400),'the road vertices follow newly loaded terrain');
 game.loaded.clear();await network.sync();assert.equal(network.stats().persistentTiles,published.tiles.length);assert(Math.abs(network.sample(-2005,3070)-initialY)<.001,'unloading detail restores persistent source heights');
 assert(network.surfaceMaterials.asphalt.isMaterial&&network.surfaceMaterials.curb.isMaterial&&network.surfaceMaterials.corridor instanceof Map,'the photographic pipeline can access all road surfaces without another shader');
 network.dispose();network=null;assert.equal(game.scene.children.length,0,'all persistent and streamed buffers are removed on shutdown');g.dispose();surface.dispose();
}finally{network?.dispose();Object.assign(globalThis,previous);}
console.log('PASS actual roadway streaming: persistent full Strip, detailed terrain replacement, unload restoration, surface-material access and cleanup');

const lateGlobals={fetch:globalThis.fetch,window:globalThis.window,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval};
globalThis.window=new EventTarget();globalThis.setInterval=()=>1;globalThis.clearInterval=()=>{};
globalThis.fetch=async url=>{
 if(String(url).includes('parking-network'))return {ok:true,json:async()=>({tiles:[]})};
 const source=readFileSync(new URL('../'+String(url).replace(/^\.\//,''),import.meta.url));return {ok:true,arrayBuffer:async()=>source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength)};
};
let lateNetwork;
try{
 let release;const delayed=new Promise(resolve=>release=resolve),group=new THREE.Group(),ground=new THREE.Group();ground.name='ground_inferred';const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-3000,400,2000,-1000,400,2000,-3000,400,4000,-1000,400,4000],3));const material=new THREE.MeshBasicMaterial();ground.add(new THREE.Mesh(g,material));group.add(ground);
 const game={scene:new THREE.Scene(),loaded:new Map([['C15_R14',group]]),origin:[666449.782,4001061.814]},firstTile=new Promise(resolve=>window.addEventListener('jc-roads-loaded',event=>{if(event.detail.tile==='C15_R14')resolve();},{once:true}));
 lateNetwork=createRoadNetwork(game,{loadStripSources:()=>delayed});await firstTile;const before=game.scene.children.find(root=>root.name==='Mapped roads C15_R14');assert(before&&before.userData.stripDataRevision===0);
 release({data:published,terrain:actualTerrain,aerial:actualAerial});await lateNetwork.ready;const after=game.scene.children.find(root=>root.name==='Mapped roads C15_R14');assert(after&&after!==before&&after.userData.stripDataRevision===1,'coverage arriving after initial streamed roads rebuilds them with the shared chainage');
 assert.equal(lateNetwork.stats().renderedStripTiles,published.tiles.length);lateNetwork.dispose();lateNetwork=null;g.dispose();material.dispose();
}finally{lateNetwork?.dispose();Object.assign(globalThis,lateGlobals);}
console.log('PASS late source coverage: initially loaded road tiles refresh their dash chainage and full-Strip material finish');

const bent=deriveStripRoadData([['bend-a',[row(20,[[664440,3998000],[664440,3998100]])]],['bend-b',[row(21,[[664490,3998150],[664440,3998100]])]]]);
const bendA=bent.tiles[0].roads[0],bendB=bent.tiles[1].roads[0];
assert(Math.abs(bendA.miters.at(-1)[0]+bendB.miters.at(-1)[0])<1e-8&&Math.abs(bendA.miters.at(-1)[1]+bendB.miters.at(-1)[1])<1e-8,'reversed county records share opposite directed miter frames');
const meshA=await buildMetricRoadGeometry([bendA],()=>0,{origin:[664440,3998000],yieldEvery:0}),meshB=await buildMetricRoadGeometry([bendB],()=>0,{origin:[664440,3998000],yieldEvery:0});
// Wide pavement is subdivided across its width. The final six vertices are
// only one narrow strip, not the full terminal cross-section. Recover its
// actual exterior edges on the shared miter plane from all emitted vertices.
const seam=[0,-100],seamFrame=bendA.miters.at(-1),seamWidth=roadCrossSection(bendA,3998100).width;
const frameLength=Math.hypot(...seamFrame),direction=seamFrame.map(v=>v/frameLength);
const endPair=layer=>{
 const points=[];for(let i=0;i<layer.positions.length;i+=3){const point=[layer.positions[i],layer.positions[i+2]],dx=point[0]-seam[0],dz=point[1]-seam[1];
  if(Math.abs(dx*direction[1]-dz*direction[0])<.001)points.push({point,along:dx*direction[0]+dz*direction[1]});
 }
 points.sort((a,b)=>a.along-b.along);assert(points.length>=2,'the emitted roadway includes the terminal cross-section');
 const edges=[points[0],points.at(-1)];
 for(let i=0;i<2;i++)assert(Math.abs(edges[i].along-(i?1:-1)*seamWidth/2*frameLength)<.001,'the terminal roadway reaches its complete mapped width');
 return edges.map(edge=>edge.point);
};
const edgeA=endPair(meshA.layers[0]),edgeB=endPair(meshB.layers[0]);for(let i=0;i<2;i++)for(let n=0;n<2;n++)assert(Math.abs(edgeA[i][n]-edgeB[i][n])<.001,'wide roadway edges meet without an aerial wedge at a reversed-record bend');
for(const tile of bent.tiles)for(const road of tile.roads)assert(road.miters.every(m=>Math.hypot(...m)<=2.00000001),'acute offset joins stay bounded');
console.log('PASS mitered road joins: wide curved carriageways meet across reversed source records without exposed ground wedges');
