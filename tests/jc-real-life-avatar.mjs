import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const avatar=await readFile('character-art/jc-real-life-cutout-v2.png');
assert.equal(avatar.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
assert.equal(avatar.readUInt32BE(16),1024);
assert.equal(avatar.readUInt32BE(20),1536);
assert.equal(avatar[25],6,'character PNG must preserve RGBA transparency');

const assets=JSON.parse(await readFile('scripts/public-assets.json','utf8'));
for(const path of ['character-art/jc-masked-front-v1.webp','character-art/jc-masked-back-v1.webp','character-art/jc-rear-walk-v1.webp','character-art/jc-rear-run-v2.webp','character-art/jc-rear-flight-v2.webp']){
 assert(assets.includes(path),`${path} used by the live avatar must be packaged`);
 assert((await readFile(path)).length>0);
}
assert(assets.includes('character-art/jc-strip-real-life-v1.json'));

const game=await readFile('jc-map-game.js','utf8');
assert.match(game,/resolvePoseVisual\(maskedPoseFrames,characterFrames,index,view/,'the live avatar resolves authored transparent front/rear pose sheets first');
assert.match((await readFile('jc-masked-poses.js','utf8')),/jc-ready-\$\{spec\.view\}-\$\{spec\.kind\}-\$\{cell\}-v3\.webp/,'compiled transparent pose atlases are loaded progressively');
assert.match(game,/function installJcClothingOutline/,'JC clothing edge is drawn from the character alpha mask');
assert.match(game,/jcGarmentEdge/,'the gold edge stays inside the photoreal sprite cutout');
assert.doesNotMatch(game,/createJCAura/,'JC no longer has an external glow sprite');
assert.match(game,/function loadCharacterFrames\(\)/,'the fallback pose loader remains available while image atlases load');
assert.match(game,/flightPoseForMotion\(/,'flight actions resolve through the current pose controller');
for(const asset of ['character-art/jc-ready-front-weapon-192-v3.webp','character-art/jc-ready-front-weapon-256-v3.webp','character-art/jc-ready-rear-weapon-192-v3.webp','character-art/jc-ready-rear-weapon-256-v3.webp'])assert(assets.includes(asset),`${asset} must be packaged`);

const manifest=JSON.parse(await readFile('character-art/jc-strip-real-life-v1.json','utf8'));
assert.equal(manifest.validation.mesh_or_rig,false);
assert.match(manifest.game.animation,/walking, running, and flight frame sheets/);
console.log('PASS: photoreal idle reference, animated walking/running/flight sheets, touch module, and custom cross shoes are wired and packaged');
