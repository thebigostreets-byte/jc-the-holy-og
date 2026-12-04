import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createDistrictLookup} from '../district-boundaries.js';
import {createCommunitySkinResolver,projectNeighborhoodZones,tilePointCoordinates} from '../neighborhood-homes.js';
import {createTileProxy} from '../city-proxy-tiles.js';
import * as THREE from '../three.module.js';

const polygon=(name,x0,x1)=>({name,parts:[{bounds:[x0,0,x1,10],outer:[[x0,0],[x1,0],[x1,10],[x0,10],[x0,0]],holes:[]}]});
const lookup=createDistrictLookup({schema:1,projection:'EPSG:32611',origin:[100,200],districts:[polygon('A',0,10),polygon('B',10,20),polygon('C',20,30)]});
const a={name:'A style',x:1,z:5},b={name:'B style',x:10.1,z:5},strip={name:'The Las Vegas Strip',x:9.8,z:5};
const resolve=createCommunitySkinResolver(lookup,[a,b,strip],[100,200]);
assert.equal(resolve(9.9,5),a,'a closer anchor in a different community must not win');
assert.equal(resolve(9.9,5,{strip:true}),strip,'Strip anchor is permitted only inside its community and corridor');
assert.equal(resolve(10.2,5,{strip:true}),b,'Strip anchor must not cross a community boundary');
const fallback=resolve(25,5);
assert.equal(fallback.name,'B style','community without an anchor keeps nearest approximate style');
assert.equal(fallback.matchProvenance,'approximate-nearest-outside-community');
assert.equal(resolve(25,5,{strip:true}).name,'B style','closest eligible fallback is retained');
const onlyStrip=createCommunitySkinResolver(lookup,[strip],[100,200]);
assert.equal(onlyStrip(25,5),null,'Strip art cannot become a fallback outside the corridor');
assert.equal(onlyStrip(25,5,{strip:true}).matchProvenance,'approximate-nearest-outside-community');
assert.equal(resolve(-1,5),null,'outside community polygons has no style');
assert.equal(resolve(NaN,5),null);
assert.equal(createCommunitySkinResolver(lookup,[a],[100.1,200])(1,1),null,'different origins fail closed');
assert.equal(createCommunitySkinResolver({...lookup,projection:'EPSG:4326'},[a],[100,200])(1,1),null);

const section={bounds:[640000,3990000,641000,3991000]},origin=[650000,4000000],translation=[100,0,-300],collider={min:[-5,0,-10],max:[15,20,20]};
const localX=translation[0]+(collider.min[0]+collider.max[0])/2,localZ=translation[2]+(collider.min[2]+collider.max[2])/2;
const near=tilePointCoordinates(section,origin,localX,localZ);
const proxy=tilePointCoordinates(section,origin,translation[0]+(collider.min[0]+collider.max[0])/2,translation[2]+(collider.min[2]+collider.max[2])/2);
assert.deepEqual(near,proxy);assert.deepEqual(near,{easting:640105,northing:3990295,x:-9895,z:9705});
assert.equal(tilePointCoordinates(section,origin,NaN,0),null);
let calls=[];
const proxyGroup=createTileProxy(THREE,section,origin,{nodes:[{name:'test',translation,extras:{buildingId:'test',collider,heightMetres:20}}]},
 {resolveCommunitySkin:(x,z,opts)=>{calls.push({x,z,opts});return null;},photos:[],physical:[],generated:{}},new Map());
assert.equal(calls.length,1,'proxy wall and roof share a single location and surface lookup');
assert.equal(calls[0].x,near.x);assert.equal(calls[0].z,near.z);
for(const mesh of proxyGroup.children){mesh.geometry.dispose();mesh.material.dispose();}

const boundaries=JSON.parse(readFileSync('data/district-boundaries.json','utf8'));
const manifest=JSON.parse(readFileSync('city-manifest.json','utf8')).manifest;
const bounds=manifest.boundsEPSG32611,cityOrigin=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];
assert.deepEqual(boundaries.origin,cityOrigin,'official boundary and city coordinate origins must match');
const realLookup=createDistrictLookup(boundaries),config=JSON.parse(readFileSync('data/neighborhood-skins.json','utf8'));
const zones=projectNeighborhoodZones(config,cityOrigin,bounds),realResolve=createCommunitySkinResolver(realLookup,zones,cityOrigin);
for(const zone of zones){const district=realLookup.at(zone.x,zone.z),chosen=realResolve(zone.x,zone.z,{strip:zone.name==='The Las Vegas Strip'});if(chosen&&!chosen.matchProvenance)assert.equal(realLookup.at(chosen.x,chosen.z),district,zone.name);}
const known=[-2345.48,3085.03];assert.equal(realLookup.at(...known)?.name,'Paradise');
const chosen=realResolve(...known,{strip:true});assert(chosen);assert.equal(realLookup.at(chosen.x,chosen.z)?.name,'Paradise');
assert.equal(realResolve(1e7,1e7),null);
console.log('Verified boundary-constrained styles, Strip restriction, projection and origin guards, coordinate parity, and Clark County data.');
