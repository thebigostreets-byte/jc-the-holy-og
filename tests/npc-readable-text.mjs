import assert from 'node:assert/strict';
import {readableText} from '../npc-dialogue.js';

assert.equal(readableText('FranÃ§ais, itâ€™s ready.'),'Français, it’s ready.','common UTF-8-as-Windows-1252 dialogue is repaired');
assert.equal(readableText('A clear NPC reply.'),'A clear NPC reply.','normal text remains unchanged');
assert.equal(readableText('Hello\u0000 there'),'Hello there','control bytes are removed before display');
assert.equal(readableText('   '),'','empty responses stay empty so the UI can show a useful retry');
console.log('PASS NPC readable text: mojibake repaired, plain text preserved, and non-printing controls removed.');
