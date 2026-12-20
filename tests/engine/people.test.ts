import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { fillNames, livingWithRole, partyBonus, personAge } from '../../src/engine/people'
import { makeContent, makeLife, makePerson } from '../helpers/fixtures'

const real = loadContent()

describe('family at birth', () => {
  it('follows each race path family origin for many seeds', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = newGame(seed, real)
      const { life } = g
      const path = real.racePaths.find((entry) => entry.raceId === life.raceId)!
      const parents = life.people.filter((p) => p.role === 'parent')
      if (path.birthFamily === 'family') expect(parents.map((p) => p.sex).sort()).toEqual(['f', 'm'])
      else expect(parents).toEqual([])
      const sibs = life.people.filter((p) => p.role === 'sibling')
      if (path.birthFamily === 'family') expect(sibs.length).toBeLessThanOrEqual(2)
      else expect(sibs).toEqual([])
      if (path.birthFamily === 'tribe') {
        expect(life.people.length).toBeGreaterThanOrEqual(2)
        expect(life.people.length).toBeLessThanOrEqual(4)
        expect(life.people.every((p) => p.tribeMember && p.role === 'friend')).toBe(true)
        expect(new Set(life.people.map((p) => p.name.split(' ').slice(-1)[0])).size).toBe(1)
      }
      if (path.birthFamily === 'none') expect(life.people).toEqual([])
      for (const s of sibs) {
        expect(personAge(life, s)).toBeGreaterThanOrEqual(1)
        expect(personAge(life, s)).toBeLessThanOrEqual(8)
      }
      if (path.birthFamily === 'family') expect(life.people.length).toBe(parents.length + sibs.length)
      expect(life.people.map((p) => p.id)).toEqual(life.people.map((_, i) => `p${i + 1}`))
      const names = life.people.map((p) => p.name)
      expect(names).not.toContain(life.name)
      expect(new Set(names).size).toBe(names.length)
      for (const p of life.people) {
        expect(p.power).toBeGreaterThanOrEqual(10)
        expect(p.power).toBeLessThanOrEqual(50)
        expect(p.alive).toBe(true)
        expect(p.inParty).toBe(false)
      }
    }
  })
  it('starts a bloodline with a surname from the list', () => {
    const skills = [{ id: 'c1', name: 'C1', tier: 'unique' as const, text: 't', cheat: true }]
    const g = newGame(3, makeContent({ skills }))
    expect(['Testwood', 'Oakrow']).toContain(g.bloodline.name)
    expect(g.bloodline.generation).toBe(1)
    const fx = newGame(3, makeContent({ skills, names: { ...makeContent().names, surnames: [] } }))
    expect(fx.bloodline.name).toBe('')
  })
  it('is deterministic for a seed', () => {
    expect(newGame(11, real)).toEqual(newGame(11, real))
  })
})

describe('people helpers', () => {
  it('computes a person age from bornAt', () => {
    expect(personAge(makeLife({ age: 10 }), makePerson({ bornAt: -25 }))).toBe(35)
  })
  it('sums a quarter of each living party member power', () => {
    const life = makeLife({
      people: [
        makePerson({ id: 'p1', power: 40, inParty: true }),
        makePerson({ id: 'p2', power: 23, inParty: true }),
        makePerson({ id: 'p3', power: 100, inParty: true, alive: false }),
        makePerson({ id: 'p4', power: 100 }),
      ],
    })
    expect(partyBonus(life)).toBe(15)
  })
  it('lists the living with a role, highest affinity first', () => {
    const life = makeLife({
      people: [
        makePerson({ id: 'p1', name: 'Ama', role: 'spouse', affinity: 30, alive: false }),
        makePerson({ id: 'p2', name: 'Bo', role: 'spouse', affinity: 40 }),
        makePerson({ id: 'p3', name: 'Cy', role: 'spouse', affinity: 70 }),
      ],
    })
    expect(livingWithRole(life, 'spouse').map((p) => p.name)).toEqual(['Cy', 'Bo'])
  })
  it('fills role placeholders with names, or someone', () => {
    const life = makeLife({ people: [makePerson({ name: 'Cy', role: 'spouse', affinity: 70 }), makePerson({ id: 'p2', name: 'Dee', role: 'friend' })] })
    expect(fillNames('{spouse} smiled at {friend}', life)).toBe('Cy smiled at Dee')
    expect(fillNames('{child} waved', life)).toBe('someone waved')
    expect(fillNames('no placeholders {here}', life)).toBe('no placeholders {here}')
  })
})

import { choiceBlockReason, meetsRequires } from '../../src/engine/conditions'
import { applyEffects } from '../../src/engine/effects'
import { agePeople, driftAffinity } from '../../src/engine/people'
import { resolveChoice } from '../../src/engine/resolve'
import { createRng, type Rng } from '../../src/engine/rng'
import { advanceYear } from '../../src/engine/year'
import { makeEvent, makeState } from '../helpers/fixtures'

const alwaysDies: Rng = {
  next: () => 0,
  int: (min) => min,
  d100: () => 50,
  chance: (p) => p > 0,
  pickWeighted: (items) => items[0]?.item,
  state: () => 0,
}
const fx = makeContent({
  races: [
    { id: 'human', name: 'Human', family: 'kin', lifespan: 75, raceLevels: 0, statMods: {}, weight: 10 },
    { id: 'slime', name: 'Slime', family: 'monstrous', lifespan: 0, raceLevels: 15, statMods: {}, weight: 1 },
    { id: 'elf', name: 'Elf', family: 'kin', lifespan: 400, raceLevels: 0, statMods: {}, weight: 1 },
  ],
})

describe('people over time', () => {
  it('drifts affinity toward 0 by the years passed, never past it', () => {
    const out = driftAffinity([makePerson({ affinity: 5 }), makePerson({ id: 'p2', affinity: -30 }), makePerson({ id: 'p3', affinity: 0 })], 10)
    expect(out.map((p) => p.affinity)).toEqual([0, -20, 0])
    expect(driftAffinity([makePerson({ affinity: -30 })], 1)[0].affinity).toBe(-29)
  })
  it('lets an old parent die, with a log, sorrow and party exit', () => {
    const life = makeLife({ age: 45, happiness: 50, people: [makePerson({ name: 'Ama', role: 'parent', bornAt: -30, inParty: true })] })
    const r = agePeople(life, fx, alwaysDies)
    expect(r.logs).toEqual(['Ama, your parent, died.'])
    expect(r.life.happiness).toBe(35)
    expect(r.life.people[0]).toMatchObject({ alive: false, inParty: false, diedAt: 45 })
  })
  it('costs only 5 happiness for a friend, and never kills an ageless person', () => {
    const life = makeLife({
      raceId: 'slime',
      age: 300,
      happiness: 50,
      people: [makePerson({ name: 'Goo', raceId: 'slime', bornAt: -200 }), makePerson({ id: 'p2', name: 'Hal', raceId: 'human', bornAt: 230 })],
    })
    const r = agePeople(life, fx, alwaysDies)
    expect(r.life.people.map((p) => p.alive)).toEqual([true, false])
    expect(r.life.happiness).toBe(45)
  })
  it('ages people by the 10-year tap of a long-lived race', () => {
    const base = makeState({
      life: makeLife({ raceId: 'elf', age: 20, people: [makePerson({ role: 'parent', raceId: 'elf', bornAt: -30, affinity: 50 })] }),
      rngState: createRng(4).state(),
    })
    const s = advanceYear(base, fx)
    expect(s.life.age).toBe(30)
    expect(personAge(s.life, s.life.people[0])).toBe(60)
    expect(s.life.people[0].affinity).toBe(40)
    const kid = makeState({ life: makeLife({ raceId: 'elf', age: 120, people: [makePerson({ role: 'child', raceId: 'elf', bornAt: 120 })] }) })
    const k = advanceYear(kid, fx)
    expect(personAge(k.life, k.life.people[0])).toBe(10)
  })
})

describe('relationship conditions and effects', () => {
  const life = makeLife({
    people: [
      makePerson({ id: 'p1', name: 'Gone', role: 'spouse', alive: false }),
      makePerson({ id: 'p2', name: 'Kid', role: 'child', affinity: 70 }),
      makePerson({ id: 'p3', name: 'Lost', role: 'child', alive: false, affinity: 90 }),
      makePerson({ id: 'p4', name: 'Pal', role: 'friend', affinity: 59 }),
    ],
  })
  it('checks hasRole, minChildren and minBonds against the living', () => {
    expect(meetsRequires(life, { hasRole: ['spouse'] }, fx)).toBe(false)
    expect(meetsRequires(life, { hasRole: ['child', 'friend'] }, fx)).toBe(true)
    expect(meetsRequires(life, { minChildren: 1 }, fx)).toBe(true)
    expect(meetsRequires(life, { minChildren: 2 }, fx)).toBe(false)
    expect(meetsRequires(life, { minBonds: 1 }, fx)).toBe(true)
    expect(meetsRequires(life, { minBonds: 2 }, fx)).toBe(false)
  })
  it('explains why a relationship choice is locked', () => {
    const choice = (requires: object) => ({ label: 'x', requires, outcomes: [{ chance: 1, effects: {} }] })
    expect(choiceBlockReason(life, choice({ hasRole: ['spouse'] }), fx)).toBe('Needs a spouse')
    expect(choiceBlockReason(life, choice({ minChildren: 2 }), fx)).toBe('Needs 2 children')
    expect(choiceBlockReason(life, choice({ minBonds: 3 }), fx)).toBe('Needs 3 close bonds')
  })
  it('adds a person with the right starting affinity', () => {
    const r = applyEffects(makeLife({ age: 20 }), { addPerson: { role: 'rival' } }, fx, createRng(1))
    expect(r.life.people).toHaveLength(1)
    expect(r.life.people[0]).toMatchObject({ id: 'p1', role: 'rival', affinity: -30, alive: true })
    expect(() => applyEffects(makeLife(), { addPerson: { role: 'friend' } }, fx)).toThrow()
  })
  it('changes affinity by role, turning a won-over rival into a friend', () => {
    const l = makeLife({ people: [makePerson({ name: 'Vex', role: 'rival', affinity: -30 }), makePerson({ id: 'p2', role: 'friend', affinity: 95 })] })
    const r = applyEffects(l, { affinity: { role: 'rival', delta: 60 } }, fx)
    expect(r.life.people[0]).toMatchObject({ role: 'friend', affinity: 30 })
    expect(r.logs).toContain('Vex is no longer your rival.')
    expect(applyEffects(l, { affinity: { role: 'friend', delta: 10.6 } }, fx).life.people[1].affinity).toBe(100)
  })
  it('fills names in event logs', () => {
    const ev = makeEvent({ id: 'laugh', choices: [{ label: 'Joke', outcomes: [{ chance: 1, effects: {}, log: '{friend} laughed.' }] }] })
    const c = makeContent({ ...fx, events: [ev] })
    const s = makeState({ pending: ['laugh'], life: makeLife({ people: [makePerson({ name: 'Dee' })] }) })
    expect(resolveChoice(s, c, 0).state.life.log.at(-1)!.text).toBe('Dee laughed.')
  })
})
