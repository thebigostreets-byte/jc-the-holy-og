import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createNpcSystem} from '../jc-npcs.js';

const scene=new THREE.Scene(),player={position:new THREE.Vector3()};
const system=createNpcSystem({scene,player,groundAt:()=>0,isSafe:()=>true,isRoadway:()=>false,count:500});
const helper=system.npcs.find(n=>n.faction==='civilian'),evacuee=system.npcs.find(n=>n.faction==='civilian'&&n!==helper);
for(const npc of [helper,evacuee]){npc.position.set(npc===helper?1:-2,1.55,0);npc.target.copy(npc.position);npc.nextWander=performance.now()+60000;npc.emotionUntil=0;npc.event=null;npc.task=null;}
helper.courage=1;helper.kindness=1;evacuee.courage=0;evacuee.kindness=0;
const origin=new THREE.Vector3(0,1.55,0),eventTime=performance.now();
system.signal('dark-attack',origin,30,{actorIdentity:'Satan'});
assert.equal(helper.task?.kind,'assist','a brave, kind civilian gets an explicit help task');
assert.equal(evacuee.task?.kind,'evacuate','a frightened civilian gets an explicit evacuation task');
assert.match(helper.currentActivity,/checking on .* after dark attack/);
assert.match(evacuee.currentActivity,/getting away from dark attack/);
assert.ok(helper.witnessMemory.entries.some(entry=>/saw Satan attack nearby/.test(entry.text)),'NPCs store a human-readable witnessed event');

helper.position.copy(helper.target);
system.update(.016,eventTime+100);
assert.equal(helper.task.phase,'act','arriving turns the travel order into an action');
system.update(.016,eventTime+5000);
assert.equal(helper.task,null,'the response resolves and returns the helper to the daily routine');
assert.equal(evacuee.protected,true,'a responding NPC checks on and protects a nearby resident');
assert.ok(evacuee.prayerPending,'a frightened resident receives a concrete help request for JC');
assert.ok(helper.witnessMemory.entries.some(entry=>/stayed with/.test(entry.text)),'the NPC remembers completing the response');
system.dispose();

const RealDate=globalThis.Date;
class NoonDate extends RealDate {getHours(){return 12;}getDay(){return 2;}}
globalThis.Date=NoonDate;
try{
  const socialScene=new THREE.Scene(),socialSystem=createNpcSystem({scene:socialScene,player,groundAt:()=>0,isSafe:()=>true,isRoadway:()=>false,count:500}),now=performance.now();
  const pair=socialSystem.npcs.filter(n=>n.faction==='civilian').slice(0,3),[speaker,listener,worker]=pair;
  for(const npc of socialSystem.npcs){npc.neighborhood=`zone-${npc.id}`;npc.householdId=`home-${npc.id}`;npc.nextWander=now+60000;npc.event=null;npc.emotionUntil=0;npc.task=null;npc.gatherTask=null;npc.missionHeld=false;npc.socialReservedUntil=0;}
  for(const npc of pair){npc.neighborhood='Test neighborhood';npc.householdId='home-test';npc.schedule={workStart:20,workEnd:6,daysOff:[]};npc.curiosity=0;npc.position.set(npc===speaker?0:5,1.55,0);npc.target.copy(npc.position);}
  worker.neighborhood='Work district';worker.householdId='home-worker';worker.schedule={workStart:8,workEnd:17,daysOff:[]};worker.position.set(20,1.55,0);worker.target.copy(worker.position);worker.nextWander=now;
  speaker.nextWander=now;
  socialSystem.update(.016,now);
  assert.equal(speaker.task?.kind,'socialize','a social decision selects a nearby resident instead of a random empty destination');
  assert.equal(listener.state,'socializing','the conversation partner visibly joins the interaction');
  assert.equal(worker.task?.kind,'work','a resident on shift chooses a work routine');
  assert.match(worker.currentActivity,/on shift as/,'the work routine describes the job and neighborhood accurately');
  speaker.position.copy(speaker.target);socialSystem.update(.016,now+100);
  assert.equal(speaker.task.phase,'act','the NPC stops at the partner and begins the conversation');
  socialSystem.update(.016,now+7000);
  assert.equal(speaker.task,null,'the social interaction ends and returns to the daily routine');
  speaker.nextWander=now+60000;listener.nextWander=now+60000;speaker.task={kind:'socialize',phase:'act',partnerId:listener.id,until:now,duration:100,eventId:'social-separated'};speaker.socialPartnerId=listener.id;listener.socialPartnerId=speaker.id;listener.socialReservedUntil=now+5000;listener.position.x+=40;
  socialSystem.update(.016,now+7200);
  assert.notEqual(speaker.task,null,'a conversation cannot complete after the partner moves away');
  assert.equal(speaker.task.phase,'travel','the speaker tries to meet the reserved partner again');
  assert.ok(speaker.witnessMemory.entries.some(entry=>/stopped to talk with/.test(entry.text)),'NPCs remember who they had a conversation with');
  worker.position.copy(worker.target);socialSystem.update(.016,now+7300);assert.equal(worker.state,'working','the NPC enters the work action on arrival');
  socialSystem.update(.016,now+27000);assert.equal(worker.task,null,'the simulated work block resolves without interrupting the NPC loop');
  assert.ok(worker.witnessMemory.entries.some(entry=>/simulated shift as/.test(entry.text)),'completed job actions become personal memory');
  socialSystem.dispose();
}finally{globalThis.Date=RealDate;}
console.log('PASS: witnessed danger creates helper/evacuation tasks; scheduled neighbors meet, talk, resolve, and remember.');
