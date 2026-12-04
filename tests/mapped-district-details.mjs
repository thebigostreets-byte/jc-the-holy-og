import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {attachMappedDistrictDetails} from '../mapped-district-details.js';
const pool={id:'osm-way-1',kind:'pool',name:'',p:[[101,201],[109,201],[109,205],[101,205],[101,201]],holes:[[[103,202],[107,202],[107,204],[103,204],[103,202]]]};
const fuel={id:'osm-node-2',kind:'fuel',name:'Test station',p:[[120,220]]};
const fairway={id:'osm-way-3',kind:'fairway',name:'',p:[[150,200],[250,200],[250,300],[150,300],[150,200]]};
globalThis.fetch=async url=>({ok:true,json:async()=>url.endsWith('manifest.json')?{tiles:['C01_R01'],source:'OpenStreetMap contributors'}:[pool,fuel,fairway]});
const group=new THREE.Group();group.position.set(100,0,200);
await attachMappedDistrictDetails(THREE,group,'C01_R01',()=>37);
const root=group.children[0],surface=root.children.find(m=>m.userData.kind==='pool');
assert(surface,'mapped pool becomes a surface');
const p=surface.geometry.getAttribute('position');
for(let i=0;i<p.count;i++){assert(p.getX(i)>=1&&p.getX(i)<=9);assert(p.getZ(i)>=1&&p.getZ(i)<=5);assert(Math.abs(p.getY(i)-37.18)<.001);}
let area=0;for(let i=0;i<p.count;i+=3)area+=Math.abs((p.getX(i+1)-p.getX(i))*(p.getZ(i+2)-p.getZ(i))-(p.getZ(i+1)-p.getZ(i))*(p.getX(i+2)-p.getX(i)))/2;
assert.equal(area,24,'mapped pool holes are excluded from the water surface');
assert(root.children.some(m=>m.userData.kind==='fuel'),'mapped fuel station equipment exists');
assert.equal(group.userData.mappedDistrictDetails.features,3);
const fairwayPositions=root.children.find(m=>m.userData.kind==='fairway').geometry.getAttribute('position');
assert(fairwayPositions.count>6,'large golf surfaces are subdivided to follow terrain');
for(let i=0;i<fairwayPositions.count;i+=3)for(let j=0;j<3;j++){const k=i+(j+1)%3;assert(Math.hypot(fairwayPositions.getX(i+j)-fairwayPositions.getX(k),fairwayPositions.getZ(i+j)-fairwayPositions.getZ(k))<=20.01,'golf triangles stay within terrain sampling distance');}
const missing=new THREE.Group();await attachMappedDistrictDetails(THREE,missing,'C00_R00',()=>0);assert.equal(missing.children.length,0);
const noTerrain=new THREE.Group();await attachMappedDistrictDetails(THREE,noTerrain,'C01_R01',()=>NaN);assert.equal(noTerrain.children[0].children.length,0,'missing terrain never places amenities at altitude zero');
group.removeFromParent();root.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
console.log('Mapped amenities preserve world coordinates, terrain height, tile coverage, and missing-terrain safety.');
