import assert from 'node:assert/strict';
import {selectNpcVoice} from '../npc-voice.js';
import {avatarFor} from '../npc-avatars.js';
const voices=[
 {name:'Samantha',lang:'en-US'}, {name:'Ava',lang:'en-US'},
 {name:'Daniel',lang:'en-GB'}, {name:'Alex',lang:'en-US'},
 {name:'Siri Female',lang:'fr-FR'},
];
for(const id of ['42','124','928']){
 const female=selectNpcVoice(voices,'female',id),male=selectNpcVoice(voices,'male',id);
 assert.ok(['Samantha','Ava'].includes(female?.name));assert.ok(['Daniel','Alex'].includes(male?.name));
 assert.equal(selectNpcVoice(voices,'female',id),female,'NPC keeps a stable voice between conversations');
}
assert.equal(selectNpcVoice([{name:'English Voice',lang:'en-US'}],'female','x'),null,'unknown voice gender is never guessed from language alone');
assert.equal(selectNpcVoice([],'male','x'),null,'Safari may load its voice list after page startup');
assert.match(avatarFor('civilian','female',0),/civilian-0[1468]/);
assert.match(avatarFor('civilian','male',0),/civilian-0[2357]/);
assert.match(avatarFor('authority','female',0),/authority-0[258]/);
assert.match(avatarFor('authority','male',0),/authority-0[13467]/);
console.log('PASS: NPC portraits and voices follow each person’s gendered identity with stable voice selection');
