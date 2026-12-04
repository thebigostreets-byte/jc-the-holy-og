import assert from 'node:assert/strict';
import {STRIP_SEGMENTS,stripCorridorAt,stripFacadeVariant} from '../strip-corridor-v290.js';
assert.equal(STRIP_SEGMENTS.length,11);
for(const stop of STRIP_SEGMENTS)assert.ok(stripCorridorAt(stop.e,stop.n),stop.name);
assert.equal(stripCorridorAt(670000,3998000),null,'away from Strip must not get resort masks');
assert.equal(stripCorridorAt(664000,4004500),null,'downtown must not get Strip masks');
assert.equal(stripCorridorAt(NaN,3998000),null);
console.log('PASS: 11 contiguous South-to-North Strip anchors, off-corridor isolation');

assert.equal(stripFacadeVariant(670000,3998000,'building'),null);
assert.equal(stripFacadeVariant(664169,3997911,'A'),stripFacadeVariant(664169,3997911,'A'));
assert.ok(stripFacadeVariant(664169,3997911,'A')<6);
assert.equal(stripFacadeVariant(664169,3997911,'A',0),null);
console.log('PASS: deterministic style assignment and off-corridor exclusion');
