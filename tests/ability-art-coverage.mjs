import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {DARK_ABILITIES} from '../combat-abilities.js';
const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
function section(start,end){const i=source.indexOf(start),j=source.indexOf(end,i);assert(i>=0&&j>i);return source.slice(i,j);}
const catalog=section('const abilities = [','const signatureAbilityIds');
const evil=section('const evilMiracles=','function activeMiracles');
const start=source.indexOf('const abilityArtIds='),end=source.indexOf('const ',source.indexOf('function abilityArt(',start)+1);
const artCode=source.slice(start,end);
const get=vm.runInNewContext(`(DARK_ABILITIES)=>{${catalog}${evil}${artCode};return {abilities,evilMiracles,abilityArt};}`) (DARK_ABILITIES);
const declared=new Set(JSON.parse(readFileSync(new URL('../scripts/public-assets.json',import.meta.url),'utf8')));
for(const {id} of [...get.abilities,...get.evilMiracles]){const path=`miracles/${get.abilityArt(id)}.webp`;assert(existsSync(new URL('../'+path,import.meta.url)),`${id}: ${path} missing`);assert(declared.has(path),`${id}: ${path} excluded from build`);}
console.log('PASS all JC and Satan ability artwork exists and is included in production');
