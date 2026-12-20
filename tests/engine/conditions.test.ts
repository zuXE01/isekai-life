import { describe, expect, it } from 'vitest'
import { choiceBlockReason, meetsRequires } from '../../src/engine/conditions'
import { makeContent, makeLife } from '../helpers/fixtures'

const content = makeContent()

describe('meetsRequires', () => {
  it('undefined requires is true', () => {
    expect(meetsRequires(makeLife(), undefined, content)).toBe(true)
  })
  it('minStat is inclusive', () => {
    expect(meetsRequires(makeLife({ stats: { mag: 40 } }), { minStat: { mag: 40 } }, content)).toBe(true)
    expect(meetsRequires(makeLife({ stats: { mag: 39 } }), { minStat: { mag: 40 } }, content)).toBe(false)
  })
  it('maxStat is inclusive', () => {
    expect(meetsRequires(makeLife({ stats: { str: 20 } }), { maxStat: { str: 20 } }, content)).toBe(true)
    expect(meetsRequires(makeLife({ stats: { str: 21 } }), { maxStat: { str: 20 } }, content)).toBe(false)
  })
  it('notFlag fails when flag is set', () => {
    expect(meetsRequires(makeLife({ flags: { has_pet: true } }), { notFlag: ['has_pet'] }, content)).toBe(false)
    expect(meetsRequires(makeLife(), { notFlag: ['has_pet'] }, content)).toBe(true)
  })
  it('flag requires truthy', () => {
    expect(meetsRequires(makeLife({ flags: { a: true } }), { flag: ['a'] }, content)).toBe(true)
    expect(meetsRequires(makeLife({ flags: { a: false } }), { flag: ['a'] }, content)).toBe(false)
  })
  it('raceFamily looks up the race', () => {
    expect(meetsRequires(makeLife({ raceId: 'slime' }), { raceFamily: ['monstrous'] }, content)).toBe(true)
    expect(meetsRequires(makeLife(), { raceFamily: ['monstrous'] }, content)).toBe(false)
  })
  it('noJob true before awakening', () => {
    expect(meetsRequires(makeLife(), { noJob: true }, content)).toBe(true)
    expect(meetsRequires(makeLife({ jobs: [{ jobId: 'swordsman', level: 1 }] }), { noJob: true }, content)).toBe(false)
  })
  it('job, race, class, hasSkill, cheatSkill', () => {
    const life = makeLife({
      jobs: [{ jobId: 'swordsman', level: 1 }],
      skills: [{ skillId: 's1', tier: 'common' }],
    })
    expect(meetsRequires(life, { job: ['swordsman'] }, content)).toBe(true)
    expect(meetsRequires(life, { job: ['mage'] }, content)).toBe(false)
    expect(meetsRequires(life, { race: ['human'] }, content)).toBe(true)
    expect(meetsRequires(life, { minClass: 'merchant' }, content)).toBe(false)
    expect(meetsRequires(makeLife({ class: 'noble' }), { minClass: 'noble' }, content)).toBe(true)
    expect(meetsRequires(life, { hasSkill: ['s1'] }, content)).toBe(true)
    expect(meetsRequires(life, { cheatSkill: ['cheat1'] }, content)).toBe(true)
    expect(meetsRequires(life, { cheatSkill: ['other'] }, content)).toBe(false)
  })
  it('combined keys are ANDed', () => {
    const life = makeLife({ stats: { mag: 50 }, flags: { a: true } })
    expect(meetsRequires(life, { minStat: { mag: 40 }, flag: ['a'] }, content)).toBe(true)
    expect(meetsRequires(life, { minStat: { mag: 40 }, flag: ['b'] }, content)).toBe(false)
  })
})

describe('mastery and mana requires', () => {
  const ranked = makeLife({ mana: 5, manaMax: 6, mastery: { flame: { rank: 2, progress: 0 } }, techniques: ['ember_spark'] })
  it('minMastery at the boundary', () => {
    expect(meetsRequires(ranked, { minMastery: { flame: 2 } }, content)).toBe(true)
    expect(meetsRequires(ranked, { minMastery: { flame: 3 } }, content)).toBe(false)
    expect(meetsRequires(ranked, { minMastery: { tempest: 0 } }, content)).toBe(true)
    expect(meetsRequires(ranked, { minMastery: { tempest: 1 } }, content)).toBe(false)
  })
  it('knowsTechnique', () => {
    expect(meetsRequires(ranked, { knowsTechnique: ['ember_spark'] }, content)).toBe(true)
    expect(meetsRequires(ranked, { knowsTechnique: ['ember_spark', 'gale_cut'] }, content)).toBe(false)
  })
  it('minMana at the boundary', () => {
    expect(meetsRequires(ranked, { minMana: 5 }, content)).toBe(true)
    expect(meetsRequires(ranked, { minMana: 6 }, content)).toBe(false)
  })
})

describe('choiceBlockReason', () => {
  const life = makeLife({ mana: 2, manaMax: 6 })
  const base = { label: 'Do it', outcomes: [{ chance: 1, effects: {} }] }
  it('null when available', () => {
    expect(choiceBlockReason(life, base, content)).toBeNull()
    expect(choiceBlockReason(life, { ...base, manaCost: 2 }, content)).toBeNull()
  })
  it('mana first', () => {
    expect(choiceBlockReason(life, { ...base, manaCost: 5, requires: { minMastery: { flame: 2 } } }, content)).toBe('Needs 5 mana')
  })
  it('names the school and title', () => {
    expect(choiceBlockReason(life, { ...base, requires: { minMastery: { flame: 2 } } }, content)).toBe('Needs Flame Adept')
  })
  it('names the technique', () => {
    expect(choiceBlockReason(life, { ...base, requires: { knowsTechnique: ['ember_spark'] } }, content)).toBe('Needs Ember Spark')
  })
  it('minMana requires reads as mana', () => {
    expect(choiceBlockReason(life, { ...base, requires: { minMana: 4 } }, content)).toBe('Needs 4 mana')
  })
  it('other keys are Locked', () => {
    expect(choiceBlockReason(life, { ...base, requires: { minStat: { str: 99 } } }, content)).toBe('Locked')
  })
})

describe('guild and depth requirements', () => {
  const member = (rank: 'F' | 'D' | 'C') => makeLife({ guild: { guildId: 'adventurers', rank, reputation: 0 } })
  const choice = (requires: object) => ({ label: 'Go', requires, outcomes: [{ chance: 1, effects: {} }] })

  it('inGuild needs membership of a listed guild', () => {
    expect(meetsRequires(member('F'), { inGuild: ['adventurers'] }, content)).toBe(true)
    expect(meetsRequires(member('F'), { inGuild: ['tower'] }, content)).toBe(false)
    expect(meetsRequires(makeLife(), { inGuild: ['adventurers'] }, content)).toBe(false)
  })
  it('minGuildRank is inclusive and needs a guild', () => {
    expect(meetsRequires(member('D'), { minGuildRank: 'D' }, content)).toBe(true)
    expect(meetsRequires(member('D'), { minGuildRank: 'C' }, content)).toBe(false)
    expect(meetsRequires(makeLife(), { minGuildRank: 'F' }, content)).toBe(false)
  })
  it('minFloor compares the deepest floor (missing = 0)', () => {
    expect(meetsRequires(makeLife({ deepestFloor: { test_cave: 5 } }), { minFloor: { test_cave: 5 } }, content)).toBe(true)
    expect(meetsRequires(makeLife({ deepestFloor: { test_cave: 4 } }), { minFloor: { test_cave: 5 } }, content)).toBe(false)
    expect(meetsRequires(makeLife(), { minFloor: { test_cave: 1 } }, content)).toBe(false)
  })
  it('explains each block', () => {
    expect(choiceBlockReason(makeLife(), choice({ inGuild: ['tower'] }), content)).toBe('Needs Test Tower membership')
    expect(choiceBlockReason(member('D'), choice({ minGuildRank: 'C' }), content)).toBe('Needs rank C')
    expect(choiceBlockReason(makeLife(), choice({ minFloor: { test_cave: 5 } }), content)).toBe('Needs floor 5 of Test Cave')
  })
})
