import { describe, expect, it } from 'vitest'
import { advanceYear } from '../../src/engine/year'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'

it('keeps an ageless Iron Body life within 120 taps even with three rests each decade', () => {
  let state = makeState({ life: makeLife({ age: 900, raceId: 'slime', health: 100,
    skills: [{ skillId: 'iron_body', tier: 'unique' }] }) })
  for (let i = 0; i < 12 && state.life.alive; i++) {
    state = advanceYear({ ...state, pending: [], life: { ...state.life, health: Math.min(100, state.life.health + 30) } }, content)
  }
  expect(state.life.alive).toBe(false)
})

const content = makeContent({
  races: [
    { id: 'human', name: 'Human', family: 'kin', lifespan: 75, raceLevels: 0, statMods: {}, weight: 1 },
    { id: 'elf', name: 'Elf', family: 'kin', lifespan: 500, raceLevels: 0, statMods: {}, weight: 1 },
    { id: 'slime', name: 'Slime', family: 'monstrous', lifespan: 0, raceLevels: 15, statMods: {}, weight: 1 },
  ],
  events: [makeEvent({ id: 'e1' })],
})

describe('advanceYear', () => {
  it('throws with a pending event', () => {
    expect(() => advanceYear(makeState({ pending: ['e1'] }), content)).toThrow()
  })
  it('throws when dead', () => {
    expect(() => advanceYear(makeState({ life: makeLife({ alive: false }) }), content)).toThrow()
  })
  it('human ages 1, elf at 20 ages 10', () => {
    expect(advanceYear(makeState(), content).life.age).toBe(1)
    const elf = makeState({ life: makeLife({ raceId: 'elf', age: 20 }) })
    expect(advanceYear(elf, content).life.age).toBe(30)
  })
  it('ageless decline grows each century so resting cannot keep a slime alive forever', () => {
    const at = (age: number) => advanceYear(makeState({ life: makeLife({ raceId: 'slime', age, health: 100 }) }), content).life.health
    expect(at(490)).toBe(80)
    expect(at(990)).toBe(55)
  })
  it('ageless slime at 200 loses 5 health', () => {
    const s = makeState({ life: makeLife({ raceId: 'slime', age: 200, health: 100 }) })
    const out = advanceYear(s, content)
    expect(out.life.age).toBe(210)
    expect(out.life.health).toBe(95)
  })
  it('awakens exactly one job at 12', () => {
    const one = makeContent({ jobs: [makeContent().jobs[0]] })
    const s = makeState({ life: makeLife({ age: 11 }) })
    const out = advanceYear(s, one)
    expect(out.life.jobs).toEqual([{ jobId: 'swordsman', level: 1 }])
    expect(out.life.focusJob).toBe('swordsman')
    expect(out.life.log.some((l) => l.text.includes('Calling is faint, but it is there: Swordsman.'))).toBe(true)
    const again = advanceYear({ ...out, pending: [] }, one)
    expect(again.life.jobs).toHaveLength(1)
  })
  it('drops a due chain whose requires fail', () => {
    const c = makeContent({
      events: [makeEvent({ id: 'chained', chainOnly: true, requires: { minStat: { str: 99 } } })],
    })
    const s = makeState({ chains: [{ id: 'chained', atAge: 1 }] })
    const out = advanceYear(s, c)
    expect(out.pending).not.toContain('chained')
    expect(out.chains).toEqual([])
  })
  it('puts a due eligible chain first', () => {
    const c = makeContent({ events: [makeEvent({ id: 'chained', chainOnly: true }), makeEvent({ id: 'e1' })] })
    const out = advanceYear(makeState({ chains: [{ id: 'chained', atAge: 1 }] }), c)
    expect(out.pending[0]).toBe('chained')
  })
  it('logs a quiet year when no event is eligible', () => {
    const c = makeContent({ events: [makeEvent({ id: 'old', ageRange: [90, 100] })] })
    const out = advanceYear(makeState(), c)
    expect(out.pending).toEqual([])
    expect(out.life.log.at(-1)?.text).toBe('A quiet year passes.')
  })
})
