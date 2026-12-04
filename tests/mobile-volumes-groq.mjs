import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createVolumeCrowd} from '../volume-crowd.js';
import {createCharacter3D} from '../jc-character3d.js';
import {createWeaponProps} from '../volume-weapons.js';
import {createGroqCrowdPlanner} from '../groq-crowd-planner.js';
import {planNpcRoutines} from '../worker/npc-planner.js';
const root=new THREE.Group(),center=new THREE.Vector3();
const npcs=Array.from({length:500},(_,i)=>({id:String(i),slot:i,position:new THREE.Vector3(i*2,1.55,0),sprite:new THREE.Object3D(),gait:.4,moving:true,faction:['civilian','authority','angel','demon'][i%4]}));
const crowd=createVolumeCrowd(root,{capacity:48});crowd.update(npcs,center,100);
assert.equal(root.children.length,10,'crowd uses bounded instance batches for body parts, hair and carried sidearms');assert(npcs.filter(n=>n.volumeVisible).length<=48);assert(npcs[0].volumeVisible);assert(!npcs[100].volumeVisible);
const mesh=root.children.find(m=>/legL/.test(m.name)),before=mesh.instanceMatrix.array.slice(0,16);npcs[0].gait=2;crowd.update(npcs,center,200);assert.notDeepEqual(mesh.instanceMatrix.array.slice(0,16),before,'volume legs animate');
center.set(800,0,0);crowd.update(npcs,center,300);assert(!npcs[0].volumeVisible);assert(npcs[400].volumeVisible);crowd.dispose();assert.equal(root.children.length,0);
for(const faction of ['jc','satan','civilian','authority','angel','demon']){const character=createCharacter3D({faction});character.userData.character.setPose(31,.5,3,100,false);assert(character.children.length>0);const weapons=createWeaponProps(character);for(const id of ['rod','sword','sidearm','ark','sling','peterSword','edenSword'])weapons.update(id,true,100);weapons.dispose();character.userData.dispose();}
const oldFetch=globalThis.fetch;let calls=0;
globalThis.fetch=async(url,options)=>{calls++;const body=JSON.parse(options.body);assert.equal(body.reasoning_effort,'low');assert.equal(body.model,'openai/gpt-oss-20b');return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({decisions:[{id:'npc-1',action:'explore'},{id:'intruder',action:'work'},{id:'npc-1',action:'rest'},{id:'npc-2',action:'teleport'}]})}}]}));};
const request=()=>new Request('https://game.test/api/npc-plan',{method:'POST',headers:{origin:'https://jc-the-holy-og.ill5299.chatgpt.site','content-type':'application/json'},body:JSON.stringify({npcs:[{id:'npc-1',occupation:'local'},{id:'npc-2'}]})});
try{const result=await planNpcRoutines(request(),{GROQ_API_KEY:'test'});assert.equal(result.status,200);assert.deepEqual((await result.json()).decisions,[{id:'npc-1',action:'explore'}]);const cached=await planNpcRoutines(request(),{GROQ_API_KEY:'test'});assert((await cached.json()).cached);assert.equal(calls,1);assert.equal((await planNpcRoutines(request(),{})).status,503);
let resolve;const planner=createGroqCrowdPlanner({request:url=>url==='/api/healthz'?Promise.resolve(new Response(JSON.stringify({npcPlanner:true}))):new Promise(r=>resolve=r)});const npc={id:1,name:'local',position:new THREE.Vector3(),state:'idle'};planner.update([npc],new THREE.Vector3(),1000);assert(planner.stats().busy,'AI runs without blocking simulation');for(let i=0;i<20&&typeof resolve!=='function';i++)await Promise.resolve();assert.equal(typeof resolve,'function','health discovery completes before the planner response is resolved');npc.event={type:'fire'};resolve(new Response(JSON.stringify({decisions:[{id:'1',action:'rest'}]})));await new Promise(r=>setTimeout(r,0));assert(!npc.aiPlan,'stale AI cannot override local emergency');planner.dispose();
}finally{globalThis.fetch=oldFetch;}
console.log('PASS: bounded animated 3D crowd, all six rigs, 3D weapon rack, Groq batch validation/cache, nonblocking decisions and emergency precedence');
// Execute the real player fallback initialization, catching factory-vs-texture errors.
const {readFileSync}=await import('node:fs');const vm=await import('node:vm');
const gameSource=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
const init=gameSource.slice(gameSource.indexOf('  const realisticTexture ='),gameSource.indexOf('  // The volume rig',gameSource.indexOf('  const realisticTexture =')));
const ctx=vm.createContext({THREE,jcRealisticTexture:null,fallbackMiracleTexture:()=>{const t=new THREE.Texture({width:64,height:64});return t;}});vm.runInContext(init,ctx);assert.equal(ctx.jcRealisticTexture.userData.jcAspect,1);
