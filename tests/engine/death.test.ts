import { describe, expect, it } from 'vitest'
import { checkDeath, finishLife, oldAgeChance, pickEnding } from '../../src/engine/death'
import { advanceYear } from '../../src/engine/year'
import { resolveChoice } from '../../src/engine/resolve'
import { applyEffects } from '../../src/engine/effects'
import { createRng } from '../../src/engine/rng'
import type { Rng } from '../../src/engine/rng'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'

describe('oldAgeChance', () => {
  it('is 0 before 80% of lifespan and 1 well past it', () => {
    expect(oldAgeChance(50, 75)).toBe(0)
    expect(oldAgeChance(83, 75)).toBe(1)
  })
})

describe('checkDeath', () => {
  it('health 0 -> health', () => {
    expect(checkDeath(makeLife({ health: 0 }), makeContent(), createRng(1))).toBe('health')
  })
  it('ageless race never dies of old age', () => {
    const life = makeLife({ raceId: 'slime', age: 5000, health: 50 })
    for (let s = 1; s < 50; s++) expect(checkDeath(life, makeContent(), createRng(s))).toBeNull()
  })
  it('old human eventually dies of old age', () => {
    expect(checkDeath(makeLife({ age: 100, health: 50 }), makeContent(), createRng(1))).toBe('old_age')
  })
})

describe('pickEnding', () => {
  const endings = [
    { id: 'fallback', title: 'F', text: 't', priority: 0 },
    { id: 'low', title: 'L', text: 't', priority: 1, requires: { minAge: 10 } },
    { id: 'high', title: 'H', text: 't', priority: 10, requires: { deathCause: ['health'] } },
  ]
  it('higher priority wins when both match', () => {
    const life = makeLife({ age: 20, deathCause: 'health' })
    expect(pickEnding(life, makeContent({ endings })).id).toBe('high')
  })
  it('falls back when none match', () => {
    expect(pickEnding(makeLife({ age: 5, deathCause: 'old_age' }), makeContent({ endings })).id).toBe('fallback')
  })
  it('respects maxAge', () => {
    const e = [...endings, { id: 'young', title: 'Y', text: 't', priority: 5, requires: { maxAge: 12 } }]
    expect(pickEnding(makeLife({ age: 8, deathCause: 'old_age' }), makeContent({ endings: e })).id).toBe('young')
    expect(pickEnding(makeLife({ age: 30, deathCause: 'old_age' }), makeContent({ endings: e })).id).toBe('low')
  })
  it('an event-unlocked ending skips its requirements but still competes on priority', () => {
    const young = makeLife({ age: 5, deathCause: 'old_age', flags: { ending_low: true } })
    expect(pickEnding(young, makeContent({ endings })).id).toBe('low')
    const grander = makeLife({ age: 20, deathCause: 'health', flags: { ending_low: true } })
    expect(pickEnding(grander, makeContent({ endings })).id).toBe('high')
  })
  it('ties go to the first in content order', () => {
    const e = [
      { id: 'fallback', title: 'F', text: 't', priority: 0 },
      { id: 'a', title: 'A', text: 't', priority: 3 },
      { id: 'b', title: 'B', text: 't', priority: 3 },
    ]
    expect(pickEnding(makeLife(), makeContent({ endings: e })).id).toBe('a')
  })
})

describe('finishLife', () => {
  it('keeps last 3 recent lists, no duplicate ending, clears pending/chains', () => {
    const state = makeState({
      life: makeLife({ alive: false, deathCause: 'health', seenEvents: ['x'] }),
      meta: { endingsUnlocked: ['fallback'], recentEvents: [['a'], ['b'], ['c']], totalLives: 3 },
      pending: ['e1'],
      chains: [{ id: 'e1', atAge: 3 }],
    })
    const out = finishLife(state, makeContent())
    expect(out.endingId).toBe('fallback')
    expect(out.meta.endingsUnlocked).toEqual(['fallback'])
    expect(out.meta.recentEvents).toEqual([['b'], ['c'], ['x']])
    expect(out.meta.totalLives).toBe(4)
    expect(out.pending).toEqual([])
    expect(out.chains).toEqual([])
  })
  it('adds a new ending', () => {
    const out = finishLife(makeState({ life: makeLife({ alive: false }) }), makeContent())
    expect(out.meta.endingsUnlocked).toEqual(['fallback'])
  })
})

describe('engine integration', () => {
  it('advanceYear kills an old character and clears pending', () => {
    const state = makeState({ life: makeLife({ age: 99, health: 90 }) })
    const out = advanceYear(state, makeContent({ events: [makeEvent()] }))
    expect(out.life.alive).toBe(false)
    expect(out.life.deathCause).toBe('old_age')
    expect(out.pending).toEqual([])
    expect(out.life.log.some((l) => l.text.includes('You died'))).toBe(true)
  })
  it('resolveChoice with health reaching 0 kills', () => {
    const ev = makeEvent({ choices: [{ label: 'Ouch', outcomes: [{ chance: 1, effects: { health: -500 } }] }] })
    const state = makeState({ pending: ['e1'] })
    const { state: out } = resolveChoice(state, makeContent({ events: [ev] }), 0)
    expect(out.life.alive).toBe(false)
    expect(out.life.deathCause).toBe('health')
  })
})

it('adds up every year you have given away', () => {
  const human = { id: 'human', name: 'Human', family: 'kin' as const, lifespan: 100, raceLevels: 0, statMods: {}, weight: 1 }
  const slime = { ...human, id: 'slime', family: 'monstrous' as const, lifespan: 0 }
  const content = makeContent({ races: [human, slime] })
  const sell = (life: ReturnType<typeof makeLife>) => applyEffects(life, { yearsLost: 10 }, content).life
  expect(sell(makeLife()).flags.shortened).toBe(10)
  expect(sell(sell(makeLife())).flags.shortened).toBe(20)
  // Saves from before years were counted hold a plain true, worth ten.
  expect(sell(makeLife({ flags: { shortened: true } })).flags.shortened).toBe(20)
  expect(sell(makeLife({ raceId: 'slime' })).flags.shortened).toBeUndefined()

  const dies = (shortened: number | boolean) => {
    const rolls: number[] = []
    const rng = { chance: (p: number) => { rolls.push(p); return false } } as unknown as Rng
    checkDeath(makeLife({ age: 80, health: 100, flags: { shortened } }), content, rng)
    return rolls[0]
  }
  expect(dies(true)).toBe(oldAgeChance(90, 100))
  expect(dies(10)).toBe(oldAgeChance(90, 100))
  expect(dies(20)).toBe(oldAgeChance(100, 100))
})
