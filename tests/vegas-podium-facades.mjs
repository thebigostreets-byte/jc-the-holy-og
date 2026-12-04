import assert from 'node:assert/strict';
import {createVegasAuthenticPlan} from '../vegas-authentic-plan.js';

const mandalay=createVegasAuthenticPlan().properties.find(property=>property.key==='mandalay');
assert.ok(mandalay,'the authored Mandalay massing remains in the Strip plan');
const facadePanes=mandalay.parts.filter(part=>part.m==='glass'&&part.d[0]===5.8&&part.d[1]===6&&part.p[1]===3.8);
const front=facadePanes.filter(part=>part.p[2]>0),back=facadePanes.filter(part=>part.p[2]<0);
assert.ok(front.length>20&&back.length>20,'both podium street faces carry window bays');
assert.ok(front.every(part=>part.p[2]-part.d[2]/2<114&&part.p[2]+part.d[2]/2>114),'front glass crosses the solid shell surface');
assert.ok(back.every(part=>part.p[2]-part.d[2]/2< -130&&part.p[2]+part.d[2]/2> -130),'rear glass crosses the solid shell surface');
const clerestories=mandalay.parts.filter(part=>part.m==='glass'&&part.d[0]===5.8&&part.d[1]===2&&part.p[1]===9.8);
assert.equal(clerestories.length,front.length+back.length,'the upper podium bay remains continuous across both faces');
console.log(`PASS Mandalay podium glazing is visible on both faces: ${front.length} lower bays per side and ${clerestories.length} upper bays.`);
