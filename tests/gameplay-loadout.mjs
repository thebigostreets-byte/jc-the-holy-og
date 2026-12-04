import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formatGameLoadout} from '../gameplay-loadout.js';

assert.equal(formatGameLoadout({weapon:'Sidearm / Soul-Taker',pack:''}),'WEAPON | SIDEARM / SOUL-TAKER | PACK | EMPTY');
assert.equal(formatGameLoadout({weapon:'Soul-Taker .44',ammo:5,capacity:8,pack:'FIRST AID x1 | STORM CELL x2'}),'WEAPON | SOUL-TAKER .44 | AMMO 5/8 | PACK | FIRST AID X1 | STORM CELL X2');
assert.equal(formatGameLoadout({weapon:'Rod of God',ammo:-4,capacity:8,pack:'  '}),'WEAPON | ROD OF GOD | AMMO 0/8 | PACK | EMPTY');
const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
assert.match(source,/formatGameLoadout\(\{weapon:equippedName,ammo:devilMode&&selectedWeapon==='sidearm'\?soulTakerAmmo:null,capacity:8,pack:pickups\?\.held\(\)\}\)/,'live HUD reflects selected weapon, Soul-Taker rounds, and player inventory');
console.log('PASS persistent loadout HUD formats equipped weapon, limited ammunition, and collected pack items.');
