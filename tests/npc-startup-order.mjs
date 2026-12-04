import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source=await readFile('jc-map-game.js','utf8');
const declaration=source.search(/\blet npcSystem=null(?:,|;)/);
const earlyRender=source.indexOf('renderPeople();');
assert(declaration>=0&&earlyRender>=0&&declaration<earlyRender,
  'npcSystem must be initialized before saved people render during HUD startup');
assert(!/let game,[^;]*\bnpcSystem\b/.test(source),
  'npcSystem must have only one lexical declaration');
console.log('PASS: saved people can render before the NPC world initializes without a temporal-dead-zone error');
