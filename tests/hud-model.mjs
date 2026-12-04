import assert from 'node:assert/strict';
import {abilityWheelPage,compassHeading,minimapPoint} from '../jc-hud-model.js';
import {selectFlightPose,selectGroundPose} from '../jc-character-pose.js';

const abilities=Array.from({length:43},(_,i)=>({id:`power-${i}`,group:['Travel','Light','World'][i%3]}));
const first=abilityWheelPage(abilities,'Travel');
assert.ok(first.items.length<=8);
assert.equal(abilityWheelPage(abilities,'Travel',first.pageCount).page,0,'wheel pages wrap safely');
assert.ok(abilityWheelPage(abilities,'Travel',first.pageCount-1).items.length>0);
for(const group of new Set(abilities.map(item=>item.group))){
  const pages=abilityWheelPage(abilities,group).pageCount,ids=[];
  for(let page=0;page<pages;page++)ids.push(...abilityWheelPage(abilities,group,page).items.map(item=>item.id));
  assert.equal(ids.length,abilities.filter(item=>item.group===group).length);
  assert.equal(new Set(ids).size,ids.length,'each category item appears exactly once across wheel pages');
}
assert.deepEqual(minimapPoint({x:10,z:-10},{x:0,z:0},100,200),{x:110,y:90});
assert.equal(compassHeading(0),0);
assert.equal(compassHeading(Math.PI/2),90);
assert.equal(selectFlightPose({rising:true,lateral:1,boosting:true}),18,'ascent keeps its dedicated raised-hand pose');
assert.equal(selectFlightPose({descending:true}),22);
assert.equal(selectGroundPose(0,4),0,'standing still uses a neutral stance, not a walk-cycle frame');
assert.equal(selectGroundPose(2,1),24);
assert.equal(selectGroundPose(2,1,true),32);
console.log('PASS: 43-power wheel pagination, circular radar projection, compass bearings, Superman ascent and neutral idle stance');
