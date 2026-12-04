import assert from 'node:assert/strict'
import { npcMindSnapshot, npcEvidencePressure } from '../npc-mind.js'
import { chooseDecision, createPopulation, identity, peerInfluence } from '../npc-population.js'

const now = Date.now()
const recent = { kind: 'event', eventType: 'building-fire', eventId: 'fire:1', at: now }
const warning = { ...recent, text: 'A neighbor told me about a fire.', confidence: 0.5, witnessType: 'hearsay' }
const heard = { ...recent, text: 'I heard a crash around the corner.', sense: 'hearing', confidence: 0.8 }
const seen = { ...recent, text: 'I saw a building fire.', sense: 'sight', confidence: 1 }
const resident = (...entries) => ({ witnessMemory: { entries } })

assert.equal(npcMindSnapshot(resident(warning), { now }).senses.sight, null)
assert.equal(npcMindSnapshot(resident(heard), { now }).senses.hearing, heard.text)
assert.equal(npcMindSnapshot(resident(heard), { now }).reason, heard.text)
const neutralSight = { kind: 'appearance', sense: 'sight', text: 'I saw a white hoodie.', at: now }
const mixed = npcMindSnapshot(resident({ ...heard, at: now - 10 }, neutralSight), { now })
assert.equal(mixed.senses.sight, neutralSight.text)
assert.equal(mixed.reason, heard.text)
assert.equal(npcEvidencePressure(resident({ ...seen, at: now + 1000 }), now), 0)
assert.equal(npcEvidencePressure(resident({ ...seen, danger: false }), now), 0)
assert.equal(npcEvidencePressure(resident(warning, heard, seen), now), npcEvidencePressure(resident(seen), now))
assert(npcEvidencePressure(resident(warning), now) < npcEvidencePressure(resident(heard), now))
assert(npcEvidencePressure(resident(heard), now) < npcEvidencePressure(resident(seen), now))
assert.equal(npcEvidencePressure(resident(seen), now + 31 * 60_000), 0)

const exposed = { ...resident(seen), currentScent: { text: 'smoke nearby', at: now } }
assert.equal(npcMindSnapshot(exposed, { now }).senses.scent, 'smoke nearby')
assert.equal(npcMindSnapshot(exposed, { now: now + 3500 }).senses.scent, 'smoke nearby')
assert.equal(npcMindSnapshot(exposed, { now: now + 5001 }).senses.scent, null)
assert.equal(npcMindSnapshot(exposed, { now }).feeling, 'alarmed')
assert.equal(chooseDecision({ courage: 0.1 }, { hour: 14, safetyPressure: npcEvidencePressure(exposed, now) }), 'rest')
assert.equal(chooseDecision({ courage: 0.9 }, { hour: 14, safetyPressure: npcEvidencePressure(exposed, now) }), 'work')

const source = { id: 1, name: 'Mara', alignmentScore: 8, personality: 'outgoing' }
const follower = { id: 2, courage: 0.2, conformity: 0.9, openness: 90, skepticism: 10, alignmentScore: 2.8, allegiance: 'neutral' }
const independent = { id: 3, courage: 0.8, conformity: 0.1, openness: 30, skepticism: 90, alignmentScore: 2.8, allegiance: 'neutral' }
assert(peerInfluence(source, follower, 'awe') > 5 * peerInfluence(source, independent, 'awe'))
const population = createPopulation(null)
assert.equal(population.converse(source, follower), true)
assert.equal(follower.allegiance, 'religious')
assert.equal(population.converse(source, independent), false)
assert.equal(independent.allegiance, 'neutral')
assert.equal(identity(0).conformity, identity(0).conformity)
assert.notEqual(identity(0).conformity, identity(1).conformity)
console.log('NPC senses, evidence, safety choices and divergent crowd decisions passed')
