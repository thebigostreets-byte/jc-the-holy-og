import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {categories,indexPlaces,insideRing,drawPlaces,installPlaceFinder} from '../vegas-places.js';
const rows=JSON.parse(readFileSync('data/vegas-places.json')),origin=[666449.782,4001061.814],index=indexPlaces(rows,origin);
for(const place of index.places){
 assert(Object.hasOwn(categories,place.kind));
 const col=Math.floor((place.easting-648949.782)/1000),row=Math.floor((place.northing-3983561.814)/1000);
 assert.equal(place.tile,'C'+String(col).padStart(2,'0')+'_R'+String(row).padStart(2,'0'));
 assert(index.near(place.x,place.z,0).has(place));
}
const outer=[[0,0],[1000,0],[1000,1000],[0,1000]],hole=[[100,100],[200,100],[200,200],[100,200]];
assert(insideRing(900,900,outer));assert(!insideRing(900,900,hole));
const park=indexPlaces([{kind:'park',label:'Park',easting:0,northing:0,polygons:[[outer,hole]]}],[0,0]);
const ctx=new Proxy({},{get:()=>()=>{}});
assert.equal(drawPlaces(ctx,park,{x:900,z:900},128,150),'Park');assert.equal(drawPlaces(ctx,park,{x:150,z:150},128,150),'');
const elements=[];
globalThis.Option=class {};
globalThis.document={createElement:tag=>{const el={tag,children:[],dataset:{},value:'',after(){},setAttribute(){},add(){},replaceChildren(){this.children=[];},append(node){this.children.push(node);}};elements.push(el);return el;}};
let attempts=0;
globalThis.fetch=async()=>({ok:++attempts>1,json:async()=>rows});
const finder=installPlaceFinder({querySelector:()=>({after(){}})},()=>({x:0,z:0}),()=>origin);
const [category,results,input]=elements;
category.value='park';category.onchange();await new Promise(resolve=>setImmediate(resolve));assert.equal(results.children[0].textContent,'Retry');
results.children[0].onclick();await new Promise(resolve=>setImmediate(resolve));
for(const kind of Object.keys(categories)){
 category.value=kind;category.onchange();
 let previous=-Infinity;
 for(const button of results.children.filter(b=>b.dataset.cityTile)){
  const p=finder.index.places[Number(button.dataset.placeId)];assert.equal(p.kind,kind);assert.equal(p.tile,button.dataset.cityTile);
  const distance=Math.hypot(p.x,p.z);assert(distance>=previous);previous=distance;
 }
 assert.equal(results.children.length,9);
}
input.value='not-a-real-place-123456';input.oninput();assert.equal(results.textContent,'No matching places.');
console.log('PASS',rows.length,'mapped destinations, all six categories, tile coordinates, park outlines and holes, nearest sorting, lookup, offline retry');
