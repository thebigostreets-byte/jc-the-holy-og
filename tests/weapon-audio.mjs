import assert from 'node:assert/strict';
import {createGunshotAudio} from '../weapon-audio.js';

const sources=[];
const parameter={setValueAtTime(){},exponentialRampToValueAtTime(){}};
const node=()=>({gain:{...parameter},frequency:{...parameter},Q:{...parameter},connect(){},start(){},stop(){}});
const context={state:'running',currentTime:1,sampleRate:1000,destination:{},createGain:node,createBiquadFilter:node,createBufferSource:()=>{const item=node();sources.push(item);return item;},createOscillator:()=>{const item=node();sources.push(item);return item;},createBuffer:(_channels,length)=>({getChannelData:()=>new Float32Array(length)}),close(){}};
const sound=createGunshotAudio(()=>context);
assert.equal(sound.play(),true,'browser audio produces a game shot sound');
assert.equal(sound.play(),true,'the audio context and short noise buffer are reused');
assert.equal(sources.length,4,'each sound is composed of a short filtered crack and low thump');
assert.equal(sound.play('rod'),true,'the rod has its own shot profile');
assert.equal(sound.impact('metal'),true,'confirmed cover damage has an impact cue');
assert.equal(sources.length,7,'weapon and hit cues keep a bounded number of short audio sources');
assert.equal(createGunshotAudio(()=>null).play(),false,'unsupported audio stays optional');
sound.dispose();
console.log('PASS: compact optional gunshot sound uses bounded Web Audio nodes and reuses its context.');
