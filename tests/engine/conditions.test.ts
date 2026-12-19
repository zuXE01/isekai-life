import { describe, expect, it } from 'vitest'
import { meetsRequires } from '../../src/engine/conditions'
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
  it('job, race, familyTier, hasSkill, cheatSkill', () => {
    const life = makeLife({
      jobs: [{ jobId: 'swordsman', level: 1 }],
      skills: [{ skillId: 's1', tier: 'common' }],
    })
    expect(meetsRequires(life, { job: ['swordsman'] }, content)).toBe(true)
    expect(meetsRequires(life, { job: ['mage'] }, content)).toBe(false)
    expect(meetsRequires(life, { race: ['human'] }, content)).toBe(true)
    expect(meetsRequires(life, { familyTier: ['noble'] }, content)).toBe(false)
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
