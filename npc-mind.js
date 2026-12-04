const SCENT_REFRESH_GRACE = 5000
const EVIDENCE_LIFETIME = 30 * 60 * 1000
const DANGER_EVENTS = /\b(?:smoke|fire|crash|gunfire|explosion|lightning|thunder|attack|danger|impact|hellfire|collapse|gunshot)\b/i
const RESOLVED_EVENTS = /(?:fire[- ]suppressed|fire[- ]contained|put out the fire|extinguished)/i

const unit = (value, fallback = 0.5) =>
    Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback

function memories(npc) {
    const entries = npc?.witnessMemory?.entries
    return Array.isArray(entries) ? entries : []
}

function description(memory) {
    return [memory?.eventType, memory?.kind, memory?.type, memory?.text, memory?.summary]
        .filter(value => typeof value === 'string')
        .join(' ')
}

function evidenceAge(memory, now) {
    const time = memory?.at ?? memory?.ts ?? memory?.time ?? memory?.timestamp
    return Number.isFinite(time) && time <= now ? now - time : Infinity
}

function isDanger(memory) {
    if (typeof memory.danger === 'boolean') return memory.danger
    const detail = description(memory)
    return DANGER_EVENTS.test(detail) && !RESOLVED_EVENTS.test(detail)
}

export function npcEvidencePressure(npc, now = Date.now()) {
    const evidence = new Map()
    for (const memory of memories(npc)) {
        const detail = description(memory)
        const age = evidenceAge(memory, now)
        if (age >= EVIDENCE_LIFETIME || !isDanger(memory)) continue
        const event = memory.eventId ?? memory.id ?? `${memory.eventType ?? detail}:${Math.floor((now - age) / 5000)}`
        const directness = memory.sense === 'sight' ? 1
            : memory.sense === 'scent' ? 0.8
                : memory.sense === 'hearing' ? 0.65
                    : memory.witnessType === 'direct' ? 0.8 : 0.3
        const freshness = 1 - age / EVIDENCE_LIFETIME
        const weight = 0.8 * directness * freshness * unit(memory.confidence, 0.8)
        evidence.set(event, Math.max(evidence.get(event) ?? 0, weight))
    }
    let pressure = 0
    for (const weight of evidence.values()) pressure += weight
    return unit(pressure, 0)
}

export function npcCrowdSusceptibility(profile) {
    const openness = unit(profile?.openness / 100)
    const skepticism = unit(profile?.skepticism / 100)
    const courage = unit(profile?.courage)
    const conformity = unit(profile?.conformity)
    return Math.max(0.08, unit(0.54 + 0.36 * (openness - 0.5)
        + 0.55 * (conformity - 0.5) - 0.55 * (skepticism - 0.5) - 0.25 * (courage - 0.5)))
}

function firstPerson(detail, verb) {
    return /^I\s/i.test(detail) ? detail : `I ${verb} ${detail}`
}

export function npcMindSnapshot(npc, { now = Date.now() } = {}) {
    const senses = { sight: null, hearing: null, scent: null }
    const latest = { sight: Infinity, hearing: Infinity }
    let threat = null
    let threatAge = Infinity
    for (const memory of memories(npc)) {
        if (memory.kind === 'rumor' || memory.witnessType === 'hearsay' || Number(memory.hearsayDepth) > 0) continue
        const sense = memory?.sense
        if (sense !== 'sight' && sense !== 'hearing') continue
        const age = evidenceAge(memory, now)
        const detail = memory.text || memory.eventType
        if (typeof detail !== 'string' || !detail || age >= EVIDENCE_LIFETIME) continue
        if (age < threatAge && isDanger(memory)) {
            threat = firstPerson(detail, sense === 'sight' ? 'saw' : 'heard')
            threatAge = age
        }
        if (age >= latest[sense]) continue
        latest[sense] = age
        senses[sense] = detail.slice(0, 120)
    }

    const scent = npc?.currentScent
    if (typeof scent === 'string') senses.scent = scent.slice(0, 120) || null
    else if (scent && evidenceAge(scent, now) < SCENT_REFRESH_GRACE) {
        senses.scent = (scent.text || scent.eventType || '').replace(/^I smell /i, '').replace(/\.$/, '').slice(0, 120) || null
    }

    const pressure = npcEvidencePressure(npc, now)
    const goal = [npc?.currentActivity, npc?.task?.label, npc?.task?.kind, npc?.intent, npc?.goal]
        .find(value => typeof value === 'string' && value.trim()) ?? 'continue my routine'
    const feeling = pressure >= 0.6 ? 'alarmed' : pressure > 0.18 ? 'uneasy' : 'steady'
    const instinct = pressure >= 0.6 ? 'find safety' : pressure > 0.18 ? 'stay alert' : 'follow my plans'
    const reason = senses.scent ? `I smell ${senses.scent}`
        : pressure > 0.18 ? threat ?? 'I remember a recent warning' : 'I have my own plans'
    return { senses, feeling, instinct, goal: goal.slice(0, 100), reason: reason.slice(0, 140) }
}
