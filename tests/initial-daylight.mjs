import assert from 'node:assert/strict';
import {initialDaylight,realismEnabled} from '../blender-realism.js';

const previous=globalThis.location;
try{
 globalThis.location={search:'?play=1&realism=1'};
 assert.equal(realismEnabled(),true,'realism remains enabled independently of starting time');
 assert.equal(initialDaylight(),false,'Vegas gameplay defaults to the existing neon night materials');
 globalThis.location={search:'?play=1&realism=1&day=1'};
 assert.equal(initialDaylight(),true,'day=1 explicitly requests a daylight start');
 globalThis.location={search:'?day=true'};
 assert.equal(initialDaylight(),false,'only the explicit day=1 value changes the starting time');
}finally{
 if(previous===undefined)delete globalThis.location;else globalThis.location=previous;
}
console.log('PASS: realistic gameplay defaults to Vegas night; explicit daylight remains available.');
