import { describe, expect, it } from 'vitest'
import { applyEffects, characterLevel, gainXp } from '../../src/engine/effects'
import { LifeSchema } from '../../src/schemas/state'
import { makeContent, makeLife } from '../helpers/fixtures'

const content = makeContent()

describe('applyEffects', () => {
  it('clamps kar, health, gold', () => {
    expect(applyEffects(makeLife(), { kar: -150 }, content).life.stats.kar).toBe(-100)
    expect(applyEffects(makeLife(), { health: 500 }, content).life.health).toBe(100)
    expect(applyEffects(makeLife({ gold: 10 }), { gold: -999 }, content).life.gold).toBe(0)
    expect(applyEffects(makeLife(), { str: 500, happiness: -500 }, content).life.stats.str).toBe(100)
    expect(applyEffects(makeLife(), { happiness: -500 }, content).life.happiness).toBe(0)
    expect(() => LifeSchema.parse(applyEffects(makeLife(), { luk: -900, kar: 900 }, content).life)).not.toThrow()
  })
  it('merges flags', () => {
    const r = applyEffects(makeLife({ flags: { a: true } }), { flag: { b: 3 } }, content)
    expect(r.life.flags).toEqual({ a: true, b: 3 })
  })
  it('addSkill adds once', () => {
    const once = applyEffects(makeLife(), { addSkill: 's1' }, makeContent({
      skills: [{ id: 's1', name: 'S', tier: 'uncommon', text: 't', cheat: false }],
    }))
    expect(once.life.skills).toEqual([{ skillId: 's1', tier: 'uncommon' }])
    const twice = applyEffects(once.life, { addSkill: 's1' }, makeContent({
      skills: [{ id: 's1', name: 'S', tier: 'uncommon', text: 't', cheat: false }],
    }))
    expect(twice.life.skills).toHaveLength(1)
  })
  it('returns chainEvent, death, unlockEnding without applying', () => {
    const r = applyEffects(
      makeLife(),
      { chainEvent: { id: 'e2', inYears: 2 }, death: { cause: 'fall' }, unlockEnding: 'end1' },
      content,
    )
    expect(r.chain).toEqual({ id: 'e2', inYears: 2 })
    expect(r.death).toBe('fall')
    expect(r.unlockEnding).toBe('end1')
    expect(r.life.alive).toBe(true)
  })
  it('does not mutate the input', () => {
    const life = makeLife({ jobs: [{ jobId: 'swordsman', level: 1 }], focusJob: 'swordsman', flags: { a: true } })
    const clone = structuredClone(life)
    applyEffects(life, { str: 5, flag: { b: true }, addSkill: 's1', xp: 500, gold: 5 }, content)
    expect(life).toEqual(clone)
  })
  it('xp effect levels the focus job', () => {
    const life = makeLife({ jobs: [{ jobId: 'swordsman', level: 1 }], focusJob: 'swordsman' })
    const r = applyEffects(life, { xp: 250 }, content)
    expect(r.life.jobs[0].level).toBe(2)
    expect(r.logs).toContain('Swordsman reached level 2.')
  })
})

describe('gainXp', () => {
  const base = { jobs: [{ jobId: 'swordsman', level: 1 }], focusJob: 'swordsman' }
  it('level 1 + 250 xp -> level 2 with 150 left', () => {
    const r = gainXp(makeLife(base), 250, content)
    expect(r.life.jobs[0].level).toBe(2)
    expect(r.life.xp).toBe(150)
    expect(r.logs).toEqual(['Swordsman reached level 2.'])
  })
  it('does not exceed maxLevel', () => {
    const r = gainXp(makeLife({ ...base, jobs: [{ jobId: 'swordsman', level: 15 }] }), 5000, content)
    expect(r.life.jobs[0].level).toBe(15)
    expect(r.life.xp).toBe(5000)
  })
  it('character level 100 blocks levels', () => {
    const life = makeLife({ ...base, raceLevels: 99 })
    const r = gainXp(life, 5000, content)
    expect(r.life.jobs[0].level).toBe(1)
    expect(characterLevel(r.life)).toBe(100)
  })
  it('no focus job: no change', () => {
    const r = gainXp(makeLife(), 100, content)
    expect(r.life.xp).toBe(0)
  })
  it('output satisfies LifeSchema', () => {
    const r = gainXp(makeLife({ ...base, raceLevels: 15 }), 100000, content)
    expect(() => LifeSchema.parse(r.life)).not.toThrow()
  })
})

describe('characterLevel', () => {
  it('sums race and job levels', () => {
    expect(characterLevel(makeLife({ raceLevels: 15, jobs: [{ jobId: 'a', level: 3 }, { jobId: 'b', level: 2 }] }))).toBe(20)
  })
})

describe('mana effects', () => {
  it('mana clamps to 0..manaMax', () => {
    expect(applyEffects(makeLife({ mana: 4, manaMax: 6 }), { mana: -99 }, content).life.mana).toBe(0)
    expect(applyEffects(makeLife({ mana: 4, manaMax: 6 }), { mana: 99 }, content).life.mana).toBe(6)
  })
  it('manaMax clamps 0..999 and pulls mana down', () => {
    const r = applyEffects(makeLife({ mana: 18, manaMax: 20 }), { manaMax: -50 }, content).life
    expect(r.manaMax).toBe(0)
    expect(r.mana).toBe(0)
    expect(applyEffects(makeLife({ mana: 1, manaMax: 990 }), { manaMax: 50 }, content).life.manaMax).toBe(999)
  })
})

describe('reputation effect', () => {
  it('adds to a member and floors at 0', () => {
    const life = makeLife({ guild: { guildId: 'adventurers', rank: 'F', reputation: 120 } })
    expect(applyEffects(life, { reputation: -500 }, content).life.guild!.reputation).toBe(0)
    expect(applyEffects(life, { reputation: 7.6 }, content).life.guild!.reputation).toBe(128)
  })
  it('leaves a non-member without a guild', () => {
    expect(applyEffects(makeLife(), { reputation: 15 }, content).life.guild).toBeUndefined()
  })
})
