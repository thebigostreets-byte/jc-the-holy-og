import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const game=await readFile('jc-map-game.js','utf8');
assert.doesNotMatch(game,/createJCAura|jcAura|aura\.scale/,'JC must not use a separate light sprite');
assert.match(game,/float jcGarment=step\(0\.24,jcMin\)\*\(1\.0-step\(0\.40,jcMax-jcMin\)\)/,
  'the colored edge mask must select light, low-chroma clothing rather than the full character alpha silhouette');
assert.match(game,/jcGarmentEdge=jcGarment\*smoothstep\(0\.06,0\.48,/,
  'the soft inner rim is confined to garment-boundary pixels');
assert.match(game,/jcRimStrength=jcGarmentEdge\*\(0\.20\+0\.17\*clamp\(jcClothLuma/,
  'the rim strength responds to the clothing texture instead of painting a flat stripe');
assert.match(game,/diffuseColor\.a\*=1\.0-jcSoftBackdrop/,
  'loose low-opacity gold artwork is trimmed without expanding the character silhouette');
assert.match(game,/vec3\(1\.0,0\.74,0\.39\)/,'the clothing edge receives a warm, fabric-preserving highlight');
assert.match(game,/setClothingOutlineScale\(frame\.texture\)/,'outline width follows the resolved still, walk, and flight frame');
assert.match(game,/applyCharacterFrame\(pose\)/,'all active animation poses pass through the clothing-outline shader');
console.log('PASS: all character poses use a soft, texture-preserving clothing rim with exterior aura trimmed');
