import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../jc-map-game.js',import.meta.url),'utf8');
for(const [needle,label] of [
 ['data-action="weapon-fire" type="button" aria-label="Fire equipped weapon">FIRE','mobile HUD exposes direct fire control'],
 ['data-action="weapon-target" type="button" aria-label="Lock or cycle enemy">TARGET','mobile HUD exposes enemy targeting control'],
 ['data-action="use-item" type="button">USE ITEM · J','mobile MORE menu exposes the inventory action'],
 ['data-action="weapon-wheel" type="button">WEAPON WHEEL','mobile MORE menu exposes the weapon wheel'],
 ["openWeaponWheelButton.id='jcOpenWeaponWheel'",'desktop HUD exposes the same weapon wheel'],
 ["openWeaponWheelButtonButton.onclick=openWeaponWheel",'unused']
]) if(label!=='unused') assert.ok(source.includes(needle),label);
assert.ok(source.includes('openWeaponWheelButton.onclick=openWeaponWheel;mobileWeaponWheelButton.onclick=openWeaponWheel'),'desktop and mobile launch the same wheel');
assert.ok(source.includes("weaponWheel.querySelector('[data-close-weapon-wheel]').onclick"),'wheel has an accessible close button');
assert.ok(source.includes('if(event.target===weaponWheel)weaponWheel.classList.remove(\'open\')'),'wheel dismisses on backdrop tap');
for(const id of ['sidearm','rod','sword','sling','peterSword','edenSword','ark'])assert.ok(source.includes(`['${id}'`),`wheel includes ${id}`);
assert.ok(source.includes("hud.querySelector('[data-action=\"weapon-fire\"]').onclick=()=>fireSelectedWeapon()"),'mobile FIRE dispatches the equipped weapon');
assert.ok(source.includes("hud.querySelector('[data-action=\"weapon-target\"]').onclick=cycleEnemyTarget"),'mobile TARGET cycles enemy locks');
assert.ok(source.includes("hud.querySelector('[data-action=\"use-item\"]').onclick=()=>pickups?.use()"),'mobile USE ITEM consumes the same inventory as keyboard J');
console.log('PASS: desktop and mobile share a seven-weapon wheel; mobile has direct fire, targeting, and inventory controls.');
