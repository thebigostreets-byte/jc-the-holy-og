import assert from 'node:assert/strict';
import {createGameActionSystem} from '../game-action-system.js';

const events=[],actions=createGameActionSystem({onChange:action=>events.push(`${action.type}:${action.state}`)});
actions.register('MOVE_TO',{step:action=>action.payload.arrived?{state:'SUCCEEDED',detail:'Arrived'}:{detail:'En route'},cancel:action=>{action.payload.cancelled=true;}});
actions.register('DEFEND',{step(){throw Error('test executor failure');}});
const actor={id:'npc-1'},move=actions.request({type:'MOVE_TO',actor,now:100,timeoutMs:1000});
assert.equal(move.state,'RUNNING');assert.deepEqual(events.slice(0,3),['MOVE_TO:REQUESTED','MOVE_TO:ACCEPTED','MOVE_TO:RUNNING']);
actions.update(200);assert.equal(actions.get(move.id).state,'RUNNING');
actions.list()[0].payload.arrived=true;
actions.update(300);assert.equal(actions.get(move.id).state,'RUNNING','returned action copies cannot mutate authoritative state');
// The handler is the sole owner of its execution state.
actions.register('MOVE_TO',{step:()=>({state:'SUCCEEDED',detail:'Reached waypoint'})});actions.update(310);
assert.equal(actions.get(move.id).state,'SUCCEEDED');
const failed=actions.request({type:'DEFEND',actor,now:400});actions.update(410);assert.equal(actions.get(failed.id).state,'FAILED');
const unsupported=actions.request({type:'CARRY_NPC',actor,now:500});assert.equal(unsupported.state,'FAILED','unregistered actions fail clearly instead of pretending to execute');
let cancelled=false;actions.register('HIDE',{step:()=>({detail:'hiding'}),cancel:()=>cancelled=true});const hiding=actions.request({type:'HIDE',actor,now:600});
assert.equal(actions.interrupt(hiding.id,'Danger escalated',610),true);assert.equal(cancelled,true);assert.equal(actions.get(hiding.id).state,'INTERRUPTED');
let timedOutCleanup=false;actions.register('FOLLOW',{step:()=>({detail:'following'}),cancel:()=>timedOutCleanup=true});const timed=actions.request({type:'FOLLOW',actor,now:700,timeoutMs:100});actions.update(800);assert.equal(actions.get(timed.id).state,'FAILED');assert.equal(timedOutCleanup,true,'timed-out actions execute their cleanup hook');
assert.equal(actions.stats().active,0);assert.ok(actions.recent().every(a=>['SUCCEEDED','FAILED','INTERRUPTED'].includes(a.state)));
console.log('PASS action lifecycle: accept/run/succeed, unsupported/failure/timeout/interruption and history.');
