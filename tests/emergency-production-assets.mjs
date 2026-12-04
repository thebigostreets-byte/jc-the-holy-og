import assert from 'node:assert/strict';
import fs from 'node:fs';

const manifest=JSON.parse(fs.readFileSync(new URL('../scripts/public-assets.json',import.meta.url),'utf8'));
for(const asset of ['emergency-director.js','game-action-system.js']){
 assert.ok(manifest.includes(asset),`${asset} is declared as a production asset`);
 assert.ok(fs.existsSync(new URL(`../dist/client/${asset}`,import.meta.url)),`${asset} was copied into the deployable client`);
}
const game=fs.readFileSync(new URL('../dist/client/jc-map-game.js',import.meta.url),'utf8');
assert.match(game,/\.\/emergency-director\.js\?v=255/,'the production game requests the incident director');
const director=fs.readFileSync(new URL('../dist/client/emergency-director.js',import.meta.url),'utf8');
assert.match(director,/game-action-system\.js/,'the production director can load its action contract');
console.log('PASS emergency production graph: all newly imported modules are present in the deployable static client.');
