import assert from 'node:assert/strict';
import {makeWindowGlowPixels} from '../photo-facades.js';
const source=new Uint8ClampedArray([
 24,19,16,255, // warm shadowed masonry
 230,215,185,255, // bright limestone
 140,98,44,255, // bronze trim
 55,65,80,255, // blue glass
 35,75,58,255, // emerald glass
 65,65,65,255, // neutral window
 90,46,36,255, // shadowed red brick
]);
const glow=makeWindowGlowPixels(source);
for(const pixel of [0,1,2,6])assert.deepEqual([...glow.slice(pixel*4,pixel*4+4)],[0,0,0,255],'masonry and trim stay unlit');
for(const pixel of [3,4,5]){assert.ok(glow[pixel*4]>0,'cool, emerald and neutral panes emit');assert.ok(glow[pixel*4]>glow[pixel*4+2],'windows emit warm light');}
assert.deepEqual(glow,makeWindowGlowPixels(source),'window glow is deterministic');
const tiled=new Uint8ClampedArray(48*48*4);for(let i=0;i<tiled.length;i+=4)tiled.set([55,65,80,255],i);
const occupied=makeWindowGlowPixels(tiled,70,145,48);
assert.ok(occupied.some((n,i)=>i%4===0&&n===0),'some window bays stay dark');
assert.ok(occupied.some((n,i)=>i%4===0&&n>0),'occupied window bays are lit');
assert.deepEqual(occupied,makeWindowGlowPixels(tiled,70,145,48));
console.log('Night facade checks passed: stone/brick unlit, blue/green/neutral glass warm, deterministic occupancy.');
