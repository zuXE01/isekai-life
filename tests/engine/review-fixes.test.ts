import { describe, expect, it } from 'vitest'
import { availableActions } from '../../src/engine/actions'
import { applyEffects } from '../../src/engine/effects'
import { makePerson as engineMakePerson, personAge } from '../../src/engine/people'
import { resolveChoice } from '../../src/engine/resolve'
import { createRng } from '../../src/engine/rng'
import { makeContent, makeEvent, makeLife, makePerson, makeState } from '../helpers/fixtures'

const races = [
  { id: 'human', name: 'Human', family: 'kin' as const, lifespan: 75, raceLevels: 0, statMods: {}, weight: 1 },
  { id: 'elf', name: 'Elf', family: 'kin' as const, lifespan: 400, raceLevels: 0, statMods: {}, weight: 1 },
]

describe('final review fixes', () => {
  it('never offers a second marriage while a spouse lives', () => {
    const content = makeContent({ races })
    const s = makeState({ life: makeLife({ age: 30, gold: 500, people: [
      makePerson({ id: 'p1', role: 'spouse', bornAt: 0, affinity: 90 }),
      makePerson({ id: 'p2', role: 'lover', bornAt: 0, affinity: 90 }),
    ] }) })
    expect(availableActions(s, content).some((o) => o.action.type === 'marry')).toBe(false)
  })
  it('an event cannot add a lover to someone already partnered (they become a friend)', () => {
    const content = makeContent({ races })
    const life = makeLife({ age: 30, people: [makePerson({ id: 'p1', role: 'lover', bornAt: 0 })] })
    const r = applyEffects(life, { addPerson: { role: 'lover' } }, content, createRng(3))
    expect(r.life.people.map((p) => p.role)).toEqual(['lover', 'friend'])
  })
  it('a new acquaintance of a short-lived race is not older than that race allows', () => {
    const content = makeContent({ races })
    const elf = makeLife({ age: 150, raceId: 'elf' })
    for (let seed = 1; seed <= 300; seed++) {
      const p = engineMakePerson(elf, content, createRng(seed), 'friend', { raceId: 'human' })
      expect(personAge(elf, p)).toBeLessThanOrEqual(Math.floor(0.7 * 75))
    }
  })
  it('names the person a choice log is about before its effects change them', () => {
    const ev = makeEvent({
      id: 'e_rival', text: 'x', requires: { hasRole: ['rival'] },
      choices: [{ label: 'Shake', outcomes: [{ chance: 1, effects: { affinity: { role: 'rival', delta: 60 } }, log: '{rival} shook your hand.' }] }],
    })
    const content = makeContent({ races, events: [ev] })
    const s = makeState({ pending: ['e_rival'], life: makeLife({ age: 20, people: [makePerson({ id: 'p1', name: 'Garrow', role: 'rival', bornAt: 0, affinity: -10 })] }) })
    const r = resolveChoice(s, content, 0)
    expect(r.state.life.log.map((l) => l.text)).toContain('Garrow shook your hand.')
    expect(r.state.life.people[0].role).toBe('friend')
  })
})
