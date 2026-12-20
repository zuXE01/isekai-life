import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { fillNames, livingWithRole, partyBonus, personAge } from '../../src/engine/people'
import { makeContent, makeLife, makePerson } from '../helpers/fixtures'

const real = loadContent()

describe('family at birth', () => {
  it('gives two parents of the player race and up to two older siblings, for many seeds', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = newGame(seed, real)
      const { life } = g
      const parents = life.people.filter((p) => p.role === 'parent')
      expect(parents.map((p) => p.sex).sort()).toEqual(['f', 'm'])
      for (const p of parents) {
        expect(p.raceId).toBe(life.raceId)
        expect(personAge(life, p)).toBeGreaterThanOrEqual(20)
        expect(personAge(life, p)).toBeLessThanOrEqual(35)
        expect(p.affinity).toBeGreaterThanOrEqual(40)
        expect(p.affinity).toBeLessThanOrEqual(80)
      }
      const sibs = life.people.filter((p) => p.role === 'sibling')
      expect(sibs.length).toBeLessThanOrEqual(2)
      for (const s of sibs) {
        expect(personAge(life, s)).toBeGreaterThanOrEqual(1)
        expect(personAge(life, s)).toBeLessThanOrEqual(8)
      }
      expect(life.people.length).toBe(parents.length + sibs.length)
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
