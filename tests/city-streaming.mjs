import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {PACKAGED_CITY_TILE_IDS} from '../city-tile-index.js';
import {sectionAtWorldPosition,shouldRequestStreamTile,streamFailureState} from '../city-streaming.js';
import {CITY_PLAY_ZONES,CITY_TRAVEL_POINTS,cityPlayZoneTiles} from '../city-play-zones.js';
import {districtForSection} from '../district-loading.js';
import {createVegasAuthenticPlan} from '../vegas-authentic-plan.js';

const {manifest}=JSON.parse(fs.readFileSync(new URL('../city-manifest.json',import.meta.url),'utf8'));
const sections=new Map(manifest.sections.map(section=>[section.id,section]));
const bounds=manifest.boundsEPSG32611;
const origin=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];
function tileCenter(id){
 const section=sections.get(id);assert.ok(section,`${id} must exist in city manifest`);
 return [(section.bounds[0]+section.bounds[2])/2-origin[0],origin[1]-(section.bounds[1]+section.bounds[3])/2];
}

const districtData=JSON.parse(fs.readFileSync(new URL('../data/district-destinations.json',import.meta.url),'utf8'));
const northStrip=sections.get('C16_R18');
const nearbyArea=districtForSection(northStrip,origin,districtData);
assert.equal(nearbyArea.name,'Meadows Village','nearby area label follows the closest mapped neighborhood anchor');
assert.equal(nearbyArea.tile,'C16_R18','nearby area label identifies the streamed tile');
assert.ok(nearbyArea.distanceMetres<1000,'nearby-area names are limited to anchors within 1 km of the tile center');
const remoteArea=districtForSection(sections.get('C34_R34'),origin,districtData);
assert.equal(remoteArea.name,'Las Vegas','distant tiles do not inherit an unrelated neighborhood name');
assert.equal(remoteArea.distanceMetres,null);

// Moving the game camera/player center along the Strip resolves each endpoint
// to a packaged tile, so normal streaming can reach them without the tile picker.
for(const id of ['C13_R14','C15_R11','C15_R12','C15_R13','C15_R14','C15_R15','C15_R16','C15_R17','C16_R16','C16_R17','C17_R11','C17_R18']){
 const [x,z]=tileCenter(id);
 assert.equal(sectionAtWorldPosition(x,z,origin,bounds),id,`streamed position must select ${id}`);
 assert.ok(PACKAGED_CITY_TILE_IDS.has(id),`${id} must be publicly available for automatic streaming`);
}
assert.equal(shouldRequestStreamTile('C15_R11','C15_R12',false,600,0),true,'crossing the north endpoint requests its tile');
assert.equal(shouldRequestStreamTile('C15_R17','C15_R16',false,600,0),true,'crossing the south endpoint requests its tile');
assert.equal(shouldRequestStreamTile('C16_R17','C15_R17',false,600,0),true,'moving east reaches the north-end resort tiles');
assert.equal(CITY_PLAY_ZONES.palms.label,'Psalms Place');
assert.ok(CITY_TRAVEL_POINTS.some(point=>point.label==='Psalms Place'&&point.tile==='C13_R14'));
assert.equal(shouldRequestStreamTile('C13_R14','C15_R14',false,600,0),true,'moving west reaches the Psalms Place tile');
assert.equal(shouldRequestStreamTile('C17_R11','C15_R11',false,600,0),true,'moving east/south reaches airport-side map tiles');
for(const [name,zone] of Object.entries(CITY_PLAY_ZONES)){
 const tiles=cityPlayZoneTiles(zone,manifest.sections);
 assert.equal(tiles.length,(zone.columns[1]-zone.columns[0]+1)*(zone.rows[1]-zone.rows[0]+1),`${name} zone is covered by a continuous tile rectangle`);
 for(const section of tiles)assert.ok(PACKAGED_CITY_TILE_IDS.has(section.id),`${name} zone tile ${section.id} is available to stream`);
 assert.ok(tiles.some(section=>section.id===zone.anchor),`${name} has a reachable landing anchor`);
}
for(const point of CITY_TRAVEL_POINTS){
 const section=sections.get(point.tile);assert.ok(section,`${point.label} tile must exist in city manifest`);
 const anchored=Number.isFinite(point.easting)&&Number.isFinite(point.northing);
 const [x,z]=anchored?[point.easting-origin[0],origin[1]-point.northing]:tileCenter(point.tile);
 if(anchored){
  assert.ok(point.easting>=section.bounds[0]&&point.easting<=section.bounds[2],`${point.label} easting must fall inside its tile`);
  assert.ok(point.northing>=section.bounds[1]&&point.northing<=section.bounds[3],`${point.label} northing must fall inside its tile`);
 }
 assert.equal(sectionAtWorldPosition(x,z,origin,bounds),point.tile,`${point.label} travel destination resolves to its tile`);
 assert.ok(PACKAGED_CITY_TILE_IDS.has(point.tile),`${point.label} travel destination is packaged`);
 if(point.sourceRoadId){
  const roads=JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL(`../data/roads/${point.tile}.json.gz`,import.meta.url))));
  const road=roads.find(item=>item.id===point.sourceRoadId);
  assert.ok(road,`${point.label} source road feature must be present`);
  assert.ok(road.points.some(([easting,northing])=>Math.hypot(easting-point.easting,northing-point.northing)<=.05),`${point.label} must lie on its mapped road geometry`);
  assert.equal(point.viewpointOf,'Skyneedle · north Strip',`${point.label} must describe its viewpoint target`);
 }
}

// The standalone survey audit is absent from the repository. Guard the authored
// placement/size against the envelope already documented in vegas-authentic-plan
// (51.67 x 51.43 m and its recorded centroid offset). This does not independently
// certify geographic accuracy or substitute a newly invented survey artifact.
const recordedTowerBounds=[-538.1829235,-838.1923161,-486.5129235,-786.7623161];
const stratPlan=createVegasAuthenticPlan().properties.find(property=>property.key==='strat');
const towerParts=stratPlan.parts.filter(part=>part.p[1]>=240&&part.p[1]<=280);
const podBounds=[Infinity,Infinity,-Infinity,-Infinity];
const includePodPoint=(x,z,radius=0)=>{podBounds[0]=Math.min(podBounds[0],x-radius);podBounds[1]=Math.min(podBounds[1],z-radius);podBounds[2]=Math.max(podBounds[2],x+radius);podBounds[3]=Math.max(podBounds[3],z+radius);};
for(const part of towerParts){
 if(part.s==='beam'){
  const radius=part.d[3];includePodPoint(stratPlan.position[0]+part.p[0],stratPlan.position[2]+part.p[2],radius);includePodPoint(stratPlan.position[0]+part.d[0],stratPlan.position[2]+part.d[2],radius);
 }else{
  const radius=part.s==='taper'?Math.max(part.d[0],part.d[2]):part.s==='sphere'?Math.max(part.d[0],part.d[2]):Math.max(part.d[0],part.d[2])/2;
  includePodPoint(stratPlan.position[0]+part.p[0],stratPlan.position[2]+part.p[2],radius);
 }
}
const [osmMinX,osmMinZ,osmMaxX,osmMaxZ]=recordedTowerBounds;
assert.ok(towerParts.length>0,'STRAT tower observation pod geometry must be measurable');
assert.ok(podBounds[0]>=osmMinX&&podBounds[2]<=osmMaxX&&podBounds[1]>=osmMinZ&&podBounds[3]<=osmMaxZ,'STRAT observation pod must retain its documented size and placement envelope');

const failed=streamFailureState(1000);
assert.equal(failed.lastWanted,'','failed tile is made eligible for another stream attempt');
assert.equal(shouldRequestStreamTile('C15_R17',failed.lastWanted,false,5999,failed.retryAt),false,'failed tile waits through backoff');
assert.equal(shouldRequestStreamTile('C15_R17',failed.lastWanted,false,6000,failed.retryAt),true,'failed tile retries automatically after backoff');
assert.equal(shouldRequestStreamTile('C15_R17',failed.lastWanted,true,6000,failed.retryAt),false,'streamer never starts duplicate loads');

console.log('Strip stream verified: continuous route tiles, mapped Skyneedle viewpoint, recorded pod size/placement envelope and five-second retries. Original geographic audit unavailable.');
