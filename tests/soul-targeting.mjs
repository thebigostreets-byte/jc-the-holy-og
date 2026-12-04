import assert from 'node:assert/strict';
import {nearestAvailableSoul} from '../soul-targeting.js';

const origin={x:0,z:0},soul=(x,z,collected=false)=>({userData:{collected},position:{distanceToSquared(point){return (x-point.x)**2+(z-point.z)**2;}}});
const far=soul(12,0),collected=soul(0,0,true),near=soul(3,4),middle=soul(-5,0);
const candidates=[far,collected,near,middle];
candidates.filter=()=>{throw Error('target lookup must not allocate a filtered copy');};
candidates.sort=()=>{throw Error('target lookup must not sort the full soul list');};
assert.equal(nearestAvailableSoul(candidates,origin),near,'nearest uncollected soul wins');
assert.equal(nearestAvailableSoul([collected],origin),null,'collected souls are ignored');
console.log('PASS soul target selection scans in place without filter/sort allocations.');
