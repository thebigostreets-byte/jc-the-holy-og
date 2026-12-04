import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createVegasAuthenticPlan} from '../vegas-authentic-plan.js';
import {STRIP_FICTIONAL_BUSINESSES} from '../fictional-businesses.js';
import {fictionalBuildingIdentities,identityPalette,loadBuildingIdentities} from '../building-identities.js';
import {VEGAS_RESORT_PROFILES} from '../vegas-resort-profiles.js';

const plan=createVegasAuthenticPlan(),businesses=Object.values(STRIP_FICTIONAL_BUSINESSES);
const brand=/Bellagio|\bParis\b|Caesars|Cosmopolitan|Flamingo|Venetian|Palazzo|\bWynn\b|Encore|\bAria\b|\bMGM\b|New York|Excalibur|Luxor|Mandalay|\bSphere\b|Planet Hollywood|Horseshoe|\bLinq\b|Harrah|Treasure Island|Waldorf|Vdara|Vanderpump|Casino Royale|Trump|\bConrad\b|\bHilton\b|Resorts World|Circus Circus|Fontainebleau|Sahara|\bStrat\b|\bW\b/i;
assert.equal(businesses.length,34);assert.equal(plan.properties.length,35);assert.equal(plan.signs.length,41);
assert.equal(new Set(businesses.map(row=>row.name)).size,34,'each authored business has a distinct original identity');
for(const property of plan.properties.filter(row=>row.key!=='streets')){
 const business=STRIP_FICTIONAL_BUSINESSES[property.key];
 assert.equal(property.name,business.name);assert(!brand.test(property.name),property.name);
 if(VEGAS_RESORT_PROFILES[business.sourceId])assert.equal(property.name,VEGAS_RESORT_PROFILES[business.sourceId].name,'stable source ID shares the existing profile name');
}
for(const sign of plan.signs){
 assert.equal(sign.text,plan.properties[sign.property].name,'every sign derives from its own property, including former sub-brand signs');
 assert(!brand.test(sign.text),sign.text);
}
// Fingerprint of the current source plan. The STRAT tower location includes
// the documented OSM way 135457469 v8 centroid correction; subsequent
// business-name fictionalization must preserve this plan geometry byte-for-byte.
const unlabeled={origin:plan.origin,materials:plan.materials,properties:plan.properties.map(({name,...property})=>property),signs:plan.signs.map(({text,...sign})=>sign)};
assert.equal(createHash('sha256').update(JSON.stringify(unlabeled)).digest('hex'),'f9706ab596efa71afbd76b93b33373cd63732339132d9bdfa479d352c3457042','fictionalization cannot move, remove or reshape architecture');

const source=JSON.parse(fs.readFileSync(new URL('../data/building-identities.json',import.meta.url))).buildings;
const recipes=new Map(Object.entries(source).map(([id,row])=>[id,identityPalette(row.sourceName||row.name)]));
const identities=fictionalBuildingIdentities(source);
assert.equal(Object.keys(identities).length,131);
assert.equal(new Set(Object.values(identities).map(row=>row.name)).size,131,'generated fallback name collisions are deterministically disambiguated');
for(const[id,row]of Object.entries(identities)){
 assert.equal(row.fictional,true);assert.equal(row.displayName,row.name);assert(!brand.test(row.name),row.name);
 assert.equal(row.sourceName,undefined,'source labels cannot leak through a display-facing field');
 assert.equal(row.sourceReference.name,source[id].sourceName||source[id].name);
 assert.equal(row.address,source[id].address,'real addresses remain geographic metadata');
 if(!VEGAS_RESORT_PROFILES[id])assert.deepEqual(identityPalette(row.name),recipes.get(id),'label changes preserve existing source material recipes');
}
const previousFetch=globalThis.fetch;
try{
 globalThis.fetch=async()=>({ok:true,json:async()=>({buildings:source})});
 const loaded=await loadBuildingIdentities();assert.deepEqual(loaded,identities,'actual loader uses fictional identities rather than only exporting an unused helper');
}finally{globalThis.fetch=previousFetch;}

const inventory=JSON.parse(fs.readFileSync(new URL('../world/business-fictionalization.json',import.meta.url)));
assert.equal(Object.keys(inventory.businesses).length,133);
for(const row of businesses){
 const entry=inventory.businesses[row.sourceId?'source:'+row.sourceId:row.propertyRef];
 assert.equal(entry.fictionalName,row.name);assert(entry.planPropertyRefs.includes(row.propertyRef));
 assert.equal(entry.geometryStatus,'approximate-unverified');assert.equal(entry.rightsStatus,'unverified');assert.equal(entry.riskLevel,'review');
}
for(const[id,row]of Object.entries(identities))assert.equal(inventory.businesses['source:'+id].fictionalName,row.name);
console.log('PASS: 34 Strip identities, 41 original signs, unchanged geometry fingerprint, 131 fictional loader records, material preservation and 133 provenance mappings. Rights remain unverified.');
