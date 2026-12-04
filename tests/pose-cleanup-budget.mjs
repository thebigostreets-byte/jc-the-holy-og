import assert from 'node:assert/strict';
import {cleanPoseImage} from '../pose-cleanup.js';
const draws=[];globalThis.document={createElement(){const canvas={};canvas.getContext=()=>({drawImage(...args){draws.push(args)},getImageData(){return {data:new Uint8ClampedArray(canvas.width*canvas.height*4)}},putImageData(){}});return canvas;}};
const result=cleanPoseImage({naturalWidth:1536,naturalHeight:2048},{maxDimension:512});assert.equal(result.width,384);assert.equal(result.height,512);assert.equal(draws[0][3],384);assert.equal(draws[0][4],512);
console.log('PASS first-use pose cleanup is capped before pixel readback/flood-fill, preserving aspect');
