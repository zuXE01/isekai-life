import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keepers } from '../../src/content/keepers'
import { keeperVisit } from '../../src/engine/keepers'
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

describe('a Keeper visit', () => {
  const real = loadContent()
  const due = Array.from({ length: 200 }, (_, i) => `life-${i}-0`)
    .find((id) => keeperVisit(makeState({ life: makeLife({ id, age: 40 }) })))!
  const card = keeperVisit(makeState({ life: makeLife({ id: due, age: 40 }) }))!
  const life = makeLife({ id: due, age: 40, health: 100 })

  it('queues the card once and marks the life', () => {
    const next = advanceYear(makeState({ life }), real)
    expect(next.pending.filter((id) => id === card)).toHaveLength(1)
    expect(next.pending.length).toBeLessThanOrEqual(4)
    expect(next.life.flags.keeper_met).toBe(true)
    const after = advanceYear({ ...next, pending: [] }, real)
    expect(after.pending.some((id) => id.startsWith('keeper_'))).toBe(false)
  })
  it('waits a year when four cards are already due', () => {
    const names = ['c1', 'c2', 'c3', 'c4']
    const extra = names.map((id) => makeEvent({ id, chainOnly: true, ageRange: [0, 200] }))
    const busy = { ...real, events: [...real.events, ...extra], eventsById: new Map([...real.eventsById, ...extra.map((e) => [e.id, e] as const)]) }
    const next = advanceYear(makeState({ life, chains: names.map((id) => ({ id, atAge: 41 })) }), busy)
    expect(next.pending).toEqual(expect.arrayContaining(names))
    expect(next.pending).not.toContain(card)
    expect(next.life.flags.keeper_met).toBeUndefined()
    expect(advanceYear({ ...next, pending: [] }, busy).pending).toContain(card)
  })
  it('comes back if you die that same year and return', () => {
    const dying = makeState({ life: { ...life, health: 0, cheatSkill: 'second_dawn', flags: {} } })
    const next = advanceYear(dying, real)
    expect(next.life.alive).toBe(true)
    expect(next.pending).toEqual([])
    expect(next.life.flags.keeper_met).toBeFalsy()
    expect(advanceYear({ ...next, pending: [], life: { ...next.life, health: 100 } }, real).pending).toContain(card)
  })
  it('passes quietly once every Keeper is gone', () => {
    const base = makeState({ life })
    const flags = Object.fromEntries(keepers.map((k) => [`keeper_${k.itemId}_gone`, true]))
    const next = advanceYear({ ...base, world: { ...base.world, flags } }, real)
    expect(next.pending.some((id) => id.startsWith('keeper_'))).toBe(false)
    expect(next.life.age).toBe(41)
  })
})
