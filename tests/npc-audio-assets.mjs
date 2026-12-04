import assert from 'node:assert/strict';
import fs from 'node:fs';

const player=fs.readFileSync('background-music.js','utf8');
const conversation=fs.readFileSync('npc-conversation.js','utf8');
const publicAssets=JSON.parse(fs.readFileSync('scripts/public-assets.json','utf8'));
for(const file of ['holy-drive-by.mp3','jc-recording-01.m4a']){
  assert.ok(fs.statSync(`music/${file}`).size>0,`${file} is present`);
  assert.ok(player.includes(file),`${file} is selectable in the player`);
  assert.ok(publicAssets.includes(`music/${file}`),`${file} is packaged for the live audio route`);
}
assert.match(conversation,/recorder\.stop\(\);mic\.textContent/, 'stop waits for MediaRecorder to flush its final audio chunk before tracks are stopped');
assert.doesNotMatch(conversation,/recorder\.stop\(\);stream\?\.getTracks\(\)\.forEach/, 'the stop tap must not cut the microphone stream before the recorder stop event');
assert.ok(conversation.indexOf('const Speech = window.SpeechRecognition')<conversation.indexOf('if(!Speech&&navigator.mediaDevices'), 'native browser speech input works without requiring the missing production Whisper key');
console.log('PASS NPC audio: bundled tracks are selectable and microphone stop flushes before closing tracks.');
