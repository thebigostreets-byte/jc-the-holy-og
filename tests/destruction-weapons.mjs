import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
const declaration=name=>{
 const line=source.split('\n').find(value=>value.startsWith(`function ${name}(`));
 assert.ok(line,`${name} is present in the mobile map engine`);
 return line;
};
const buildingMaxHealth=Function(`return (${declaration('buildingMaxHealth').replace(/^function /,'function ')})`)();
const edits=new Map(),buildings=new Map(),chunks=new Map(),events=[];let persistCount=0,destroyCount=0;
const building={userData:{buildingId:'NGA14-42',heightMetres:20,collider:{min:[0,0,0],max:[10,20,10]}}};
buildings.set(building.userData.buildingId,building);
const window={dispatchEvent:event=>events.push(event)};
const CustomEvent=class {constructor(type,options){this.type=type;this.detail=options.detail;}};
const destroy=(ob,mode,save)=>{destroyCount++;chunks.set(ob.userData.buildingId,[]);if(save){const row=edits.get(ob.userData.buildingId)||{};row.state=mode;row.buildingHealth=0;edits.set(ob.userData.buildingId,row);}};
const damageSource=declaration('damageBuilding');
const damageBuilding=Function('buildings','chunks','edits','buildingMaxHealth','destroy','persist','window','CustomEvent',`${damageSource}; return damageBuilding;`)(buildings,chunks,edits,buildingMaxHealth,destroy,()=>persistCount++,window,CustomEvent);

const maxHealth=buildingMaxHealth(building);
assert.ok(maxHealth>=120&&maxHealth<=1800,'durability scales to a bounded building health value');
const first=damageBuilding(building,25,'explode');
assert.deepEqual({damaged:first.damaged,destroyed:first.destroyed,health:first.health,maxHealth:first.maxHealth},{damaged:true,destroyed:false,health:maxHealth-25,maxHealth});
assert.equal(edits.get(building.userData.buildingId).buildingHealth,maxHealth-25,'partial weapon damage persists by permanent building ID');
assert.equal(events.at(-1).type,'jc:building-damaged','partial hits publish a damage event');
assert.equal(damageBuilding(building.userData.buildingId,0,'explode').damaged,false,'zero damage is ignored');
const final=damageBuilding(building,maxHealth,'explode');
assert.equal(final.destroyed,true,'the building enters destruction at zero health');
assert.equal(destroyCount,1,'lethal damage invokes destruction once');
assert.equal(events.filter(event=>event.type==='jc:building-destroyed').length,0,'the engine destruction event is owned by destroy()');
const repeated=damageBuilding(building,1000,'explode');
assert.equal(repeated.damaged,false,'further impacts cannot damage an already destroyed building');
assert.equal(destroyCount,1,'repeated impacts cannot rebuild its debris or replay its collapse');
assert.ok(persistCount>=2,'health changes are persisted');

assert.match(source,/mobileMap\?18:56/,'per-destruction debris has a strict mobile and desktop limit');
assert.match(source,/Math\.min\(maxForEvent,Math\.max\(0,particleCap-particles\.length\)\)/,'the existing global debris cap also bounds destruction');
assert.match(source,/if\(chunks\.has\(id\)\)return 0/,'destroy is idempotent while rubble exists');
assert.match(source,/delete e\.buildingHealth/,'rebuild clears accumulated weapon damage');
assert.match(source,/if\(Number\.isFinite\(e\.buildingHealth\)\)/,'building damage round-trips through the edit import path');
console.log('PASS: weapon damage durability, persistence, one-time destruction, rebuild reset, and bounded debris.');
