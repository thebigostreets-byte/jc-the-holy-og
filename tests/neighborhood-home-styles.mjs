import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {buildingSurface,buildingHash} from '../physical-building-materials.js';
import {neighborhoodHomeStyles,householdHomeStyle} from '../neighborhood-homes.js';
const photos=Array.from({length:6},()=>new THREE.Texture()),physical=Array.from({length:6},()=>new THREE.Texture());
const generated={residential:new THREE.Texture(),homes:Array.from({length:4},()=>new THREE.Texture())};
assert.equal(new Set(generated.homes).size,4,'fixture has four genuinely distinct facade maps');
for(const district of ['12:10','3:9','8:7','14:2']){
 const styles=neighborhoodHomeStyles(district),maps=new Set(),seen=new Set();
 assert.ok([3,4].includes(styles.length));
 for(let i=0;i<128;i++){
  const surface=buildingSurface(`home-${i}`,5,photos,physical,null,generated,district,{width:12,depth:10});
  assert.ok(styles.includes(surface.homeStyle));
  assert.equal(surface.map,generated.homes[['stucco','concrete','brick','stone'].indexOf(surface.homeStyle)]);
  maps.add(surface.map);seen.add(surface.homeStyle);
 }
 assert.equal(seen.size,styles.length,`${district} exercises every selected style`);
 assert.equal(maps.size,styles.length,`${district} uses three or four genuinely distinct home maps`);
}
const a=buildingSurface('C15_R14-home-a',5,photos,physical,null,generated,'12:10');
const b=buildingSurface('C15_R14-home-b',5,photos,physical,null,generated,'12:10');
assert.notEqual(a.signature,b.signature,'homes retain distinct facade recipes');
assert.deepEqual(householdHomeStyle(0,0,'home-1'),householdHomeStyle(0,0,'home-1'));
const shopId='commercial-name',shop=buildingSurface(shopId,5,photos,physical,{name:'Neighborhood Shop'},generated,'12:10');
assert.equal(shop.map,photos[[1,2,5,4][buildingHash(shopId)%4]],'short non-home shops use an assigned photo facade rather than a home elevation');
assert.equal(shop.homeStyle,null);
for(const identity of [null,{name:'Distribution warehouse'}]){
 const warehouse=buildingSurface('large-low-warehouse',5,photos,physical,identity,generated,'12:10',{width:120,depth:80});
 assert.equal(warehouse.homeStyle,null,'large low warehouses never receive home styles');
 assert.ok(!generated.homes.includes(warehouse.map));
 assert.ok(!warehouse.skinKey.startsWith('home-'));
}
console.log('PASS: districts use 3/4 distinct generated home maps; low warehouses keep non-home skins.');
