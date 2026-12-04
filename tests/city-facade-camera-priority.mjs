import assert from 'node:assert/strict';
import {cameraFacingFacadeEdges} from '../city-building-detail.js';

const north={id:'north',x:-5,z:-5,dx:10,dz:0,nx:0,nz:-1};
const east={id:'east',x:5,z:-5,dx:0,dz:10,nx:1,nz:0};
const south={id:'south',x:5,z:5,dx:-10,dz:0,nx:0,nz:1};
const west={id:'west',x:-5,z:5,dx:0,dz:-10,nx:-1,nz:0};
assert.deepEqual(cameraFacingFacadeEdges([north,east,south,west],{x:0,z:100}).map(edge=>edge.id),['south','east','west','north']);
const reversedEast={...east,nx:-1};
const corrected=cameraFacingFacadeEdges([reversedEast,north],{x:100,z:0},{x:0,z:0});
assert.equal(corrected[0].id,'east');assert.equal(corrected[0].nx,1,'legacy triangle winding cannot send relief inside the building');
assert.equal(cameraFacingFacadeEdges([north,east],null)[0],north,'missing camera data preserves source edge order');
console.log('PASS near-building facade detail prioritizes camera-facing exterior walls with stable ties.');
