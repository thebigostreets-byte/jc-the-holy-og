import assert from 'node:assert/strict';
import {wantedHudModel} from '../wanted-hud-model.js';
import {readFile} from 'node:fs/promises';

const clear=wantedHudModel();
assert.equal(clear.visible,false);
assert.deepEqual(clear.active,[false,false,false,false,false]);
assert.equal(wantedHudModel({stars:-2}).level,0);
assert.equal(wantedHudModel({stars:9}).level,5);
assert.equal(wantedHudModel({stars:2.9}).level,2);
const active=wantedHudModel({stars:3,officerSight:true});
assert.equal(active.visible,true);
assert.deepEqual(active.active,[true,true,true,false,false]);
assert.match(active.status,/BREAK LINE OF SIGHT/);
assert.match(active.ariaLabel,/3 of 5 wanted stars/);
const searching=wantedHudModel({stars:1,officerSight:false});
assert.match(searching.status,/SEARCHING LAST KNOWN POSITION/);

const source=await readFile(new URL('../jc-map-game.js',import.meta.url),'utf8');
assert.match(source,/id='jcWantedHud'/,'wanted state has a dedicated HUD panel');
assert.match(source,/aria-live','polite'/,'wanted changes are announced accessibly');
assert.match(source,/pagehide'.*clearInterval\(wantedHudTimer\)/,'the HUD refresh timer is released on exit');
console.log('PASS wanted HUD: bounded five-star model, sight/search states, accessible announcement and timer cleanup');
