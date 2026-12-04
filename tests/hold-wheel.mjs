import assert from 'node:assert/strict';
import {createHoldWheelGesture,holdWheelSlot} from '../jc-hold-wheel.js';

let now=0,next=1;const timers=new Map(),events=[];
const schedule=(fn,ms)=>{const id=next++;timers.set(id,{fn,at:now+ms});return id;};
const unschedule=id=>timers.delete(id);
const tick=ms=>{now+=ms;for(const [id,timer] of [...timers])if(timer.at<=now){timers.delete(id);timer.fn();}};
let allowed=true;
const input=createHoldWheelGesture({schedule,unschedule,canOpen:()=>allowed,onOpen:point=>events.push(['open',point]),onMove:({dx,dy})=>holdWheelSlot(dx,dy),onSelect:id=>events.push(['select',id]),onClose:()=>events.push(['close'])});
const pointer=(x=100,y=100,id=1)=>({clientX:x,clientY:y,pointerId:id});
input.down(pointer());tick(379);assert.equal(events.length,0,'a quick tap does not open a menu');assert.equal(input.up(pointer()),false);tick(1);assert.equal(events.length,0);
input.down(pointer());tick(380);assert.equal(input.isOpen(),true,'wheel opens before pointerup');assert.deepEqual(events.shift(),['open',{x:100,y:100}]);
assert.equal(input.move(pointer(180,100)),true,'held gesture consumes pointer movement');assert.equal(input.up(pointer(180,100)),true,'release cannot fall through to tap or swipe casting');
assert.deepEqual(events.splice(0),[['close'],['select',2]],'release equips the highlighted right-hand action after closing');
input.down(pointer());tick(380);input.move(pointer(100,20));input.move(pointer());input.up(pointer());assert.deepEqual(events.splice(0).map(e=>e[0]),['open','close'],'moving back into the center cancels');
input.down(pointer());input.move(pointer(130,100));tick(380);assert.equal(input.isOpen(),false);assert.equal(input.up(pointer(200,100)),false,'an early swipe stays with existing flick/swipe controls');assert.equal(events.length,0);
input.down(pointer());input.down(pointer(110,100,2));tick(380);assert.equal(input.isOpen(),false,'two-finger gestures never open the hold wheel');input.up(pointer());input.up(pointer(110,100,2));
input.down(pointer());tick(380);input.down(pointer(110,100,2));assert.equal(input.isOpen(),false);assert.equal(input.up(pointer()),true);assert.equal(input.up(pointer(110,100,2)),true,'adding another finger cancels without firing either action');assert.deepEqual(events.splice(0).map(e=>e[0]),['open','close']);
for(const type of ['cancel','interrupted']){
  input.down(pointer());tick(380);input[type](type==='interrupted'?pointer():undefined);input.up(pointer(180,100));assert.deepEqual(events.splice(0).map(e=>e[0]),['open','close'],`${type} never selects a power`);
}
input.down(pointer());tick(380);input.cancel();input.down(pointer(100,100,77));tick(380);assert.equal(input.isOpen(),true,'a fresh pointer still works after a cancelled touch never receives pointerup');input.up(pointer(100,20,77));assert.deepEqual(events.splice(0).map(e=>e[0]),['open','close','open','close','select']);
input.down(pointer());allowed=false;tick(380);assert.equal(input.isOpen(),false,'opening settings or leaving play cancels a pending hold');input.up(pointer());allowed=true;
input.down(pointer());tick(380);allowed=false;input.up(pointer(100,20));assert.deepEqual(events.splice(0).map(e=>e[0]),['open','close'],'losing play permission before release cancels selection');allowed=true;
for(let index=0;index<8;index++){
  const angle=-Math.PI/2+index*Math.PI/4;
  assert.equal(holdWheelSlot(Math.cos(angle)*80,Math.sin(angle)*80),index);
}
assert.equal(holdWheelSlot(0,0),null);assert.equal(holdWheelSlot(18,18),null);
assert.equal(timers.size,0,'no hold timers survive completion or cancellation');
console.log('PASS timed hold opens before release, eight directions, release to select, center cancellation, taps/swipes, multitouch, lost capture and focus recovery.');
