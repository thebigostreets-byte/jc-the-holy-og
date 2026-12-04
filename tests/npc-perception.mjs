import assert from 'node:assert/strict';
import {directConversationObservation,NPC_TALK_RANGE_METERS} from '../npc-perception.js';

const npc={position:{x:0,y:0,z:0}},player={x:3,y:0,z:4};
const close=directConversationObservation(npc,player,{identity:'JC the Holy OG',state:'hovering',appearance:'white hoodie'});
assert.equal(close.speakerVisible,true);
assert.equal(close.identity,'JC the Holy OG');
assert.equal(close.proximity,'a few steps away');
assert.equal(close.distanceMeters,5);
assert.equal(close.direction,'to my south');
assert.equal(directConversationObservation(npc,{x:70,y:0,z:0}),null,'NPCs do not hold live conversation at a distance');
assert.equal(directConversationObservation(npc,{x:0,y:49,z:0}),null,'a far-above player is not described as standing beside the NPC');
assert.equal(directConversationObservation(npc,player,{canSee:false}),null,'occlusion blocks direct speaker recognition');
assert.equal(NPC_TALK_RANGE_METERS,65);
console.log('PASS: NPC speaker recognition is identity-aware, nearby, and visibility-gated.');
