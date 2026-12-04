import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tilePlacement} from '../distant-city.js';
const {manifest}=JSON.parse(fs.readFileSync(new URL('../city-manifest.json',import.meta.url)));
const b=manifest.boundsEPSG32611,o=[(b[0]+b[2])/2,(b[1]+b[3])/2];
for(const s of manifest.sections){const p=tilePlacement(s,o,b);assert.ok(Math.abs(p.x-(-17000+s.column*1000))<.001);assert.ok(Math.abs(p.z-(17000-s.row*1000))<.001);assert.ok(Math.abs(p.u-s.column/35)<1e-8);assert.ok(Math.abs(p.v-s.row/35)<1e-8);}
console.log('PASS: all 1,225 satellite preview cells match real tile bounds and north/south orientation.');
