import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const game=await readFile(new URL('../jc-map-game.js',import.meta.url),'utf8');
assert.match(game,/id='jcCharacterPicker'/,'a first-entry character picker exists');
const pickerMarkupSource=game.match(/characterPicker\.innerHTML=("(?:\\.|[^"])*");/);
assert.ok(pickerMarkupSource,'the picker contains a static, accessible choice layout');
const pickerMarkup=JSON.parse(pickerMarkupSource[1]);
assert.match(pickerMarkup,/data-player-side="jc" aria-label="Choose JC:[^"]*"><img src="\/character-art\/jc-picker-portrait-v2\.png"/,'JC is shown as an illustrated choice');
assert.match(pickerMarkup,/data-player-side="satan" aria-label="Choose Satan:[^"]*"><img src="\/character-art\/satan-picker-portrait-v3\.png"/,'Satan is shown beside JC with the current portrait');
assert.match(game,/\.jc-picker-sides\{[^}]*grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/,'both character cards render in parallel columns');
assert.match(game,/@media\(max-width:620px\)[\s\S]*?\.jc-picker-sides\{width:100%;gap:7px\}/,'both character cards remain side by side on narrow screens');
assert.match(game,/#jcCharacterPicker button:focus-visible/,'both side cards keep a visible keyboard focus indicator');
assert.match(game,/@media\(prefers-reduced-motion:reduce\)/,'picker animation respects reduced motion');
assert.match(game,/setPlayerFaction\(asSatan\)/,'both choices use the same canonical faction setup');
assert.match(game,/if\(startQueued\|\|new URLSearchParams\(location\.search\)\.get\('play'\)==='1'\)openCharacterPicker\(\)/,
  'the direct 3D-game entry waits for a character choice before play');
assert.match(game,/uniform float jcSatanMode/,'Satan appearance is a shader variant on the common player texture');
assert.match(game,/jcDevilRed=diffuseColor\.rgb\*vec3\(1\.28,0\.25,0\.20\)/,'Satan keeps JC body proportions while receiving a red palette');
const character=await readFile(new URL('../jc-character3d.js',import.meta.url),'utf8');
assert.match(character,/Satan pointed black goatee/,'Satan has a visible goatee');
assert.doesNotMatch(character,/ballcap crown|ballcap brim/,'Satan exposes his bald head');
assert.match(game,/#jcWeaknessReadout\{[^}]*pointer-events:none\}/,'the Satan weakness panel does not block camera swipes or free movement');
assert.match(game,/#jcWeaknessReadout button\{[^}]*pointer-events:auto\}/,'the explicit temptation button stays interactive');
console.log('PASS: first-run side selection, shared Satan proportions, and bald Satan with goatee are wired');
