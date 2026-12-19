import { describe, it, expect } from 'vitest'
import { eligibleEvents, pickEvents } from '../../src/engine/events'
import { createRng } from '../../src/engine/rng'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'

const ids = (evs: { id: string }[]) => evs.map((e) => e.id)

describe('eligibleEvents', () => {
  it('excludes out-of-age events', () => {
    const content = makeContent({ events: [makeEvent({ id: 'a', ageRange: [5, 10] })] })
    expect(eligibleEvents(makeState({ life: makeLife({ age: 4 }) }), content)).toEqual([])
    expect(eligibleEvents(makeState({ life: makeLife({ age: 11 }) }), content)).toEqual([])
    expect(ids(eligibleEvents(makeState({ life: makeLife({ age: 5 }) }), content))).toEqual(['a'])
    expect(ids(eligibleEvents(makeState({ life: makeLife({ age: 10 }) }), content))).toEqual(['a'])
  })

  it('excludes once events already seen', () => {
    const content = makeContent({ events: [makeEvent({ id: 'a', once: true })] })
    expect(eligibleEvents(makeState({ life: makeLife({ seenEvents: ['a'] }) }), content)).toEqual([])
    expect(ids(eligibleEvents(makeState(), content))).toEqual(['a'])
  })

  it('respects cooldowns', () => {
    const content = makeContent({ events: [makeEvent({ id: 'a', cooldown: 3 })] })
    const at = (age: number) =>
      eligibleEvents(makeState({ life: makeLife({ age, cooldowns: { a: 13 } }) }), content)
    expect(at(12)).toEqual([])
    expect(ids(at(13))).toEqual(['a'])
  })

  it('excludes chainOnly events', () => {
    const content = makeContent({ events: [makeEvent({ id: 'a', chainOnly: true })] })
    expect(eligibleEvents(makeState(), content)).toEqual([])
  })

  it('applies requires', () => {
    const content = makeContent({ events: [makeEvent({ id: 'a', requires: { flag: ['x'] } })] })
    expect(eligibleEvents(makeState(), content)).toEqual([])
    expect(ids(eligibleEvents(makeState({ life: makeLife({ flags: { x: true } }) }), content))).toEqual(['a'])
  })
})

describe('pickEvents', () => {
  it('never picks out-of-age or chainOnly events', () => {
    const content = makeContent({
      events: [
        makeEvent({ id: 'old', ageRange: [50, 60] }),
        makeEvent({ id: 'chain', chainOnly: true }),
        makeEvent({ id: 'ok' }),
      ],
    })
    for (let s = 0; s < 50; s++) {
      expect(pickEvents(makeState(), content, createRng(s), 3)).toEqual(['ok'])
    }
  })

  it('has no duplicates within one pick', () => {
    const content = makeContent({
      events: ['a', 'b', 'c', 'd'].map((id) => makeEvent({ id })),
    })
    for (let s = 0; s < 50; s++) {
      const picked = pickEvents(makeState(), content, createRng(s), 4)
      expect(picked).toHaveLength(4)
      expect(new Set(picked).size).toBe(4)
    }
  })

  it('returns [] when nothing is eligible', () => {
    expect(pickEvents(makeState(), makeContent(), createRng(1), 2)).toEqual([])
  })

  it('down-weights recently seen events', () => {
    const content = makeContent({ events: [makeEvent({ id: 'recent' }), makeEvent({ id: 'fresh' })] })
    const state = makeState({ meta: { endingsUnlocked: [], recentEvents: [['recent']], totalLives: 1 } })
    const rng = createRng(42)
    let recent = 0
    for (let i = 0; i < 2000; i++) if (pickEvents(state, content, rng, 1)[0] === 'recent') recent++
    expect(recent / 2000).toBeLessThan(0.35)
    expect(recent).toBeGreaterThan(0)
  })

  it('favours events tagged with the focus job', () => {
    const content = makeContent({
      events: [makeEvent({ id: 'tagged', tags: ['swordsman'] }), makeEvent({ id: 'plain' })],
    })
    const state = makeState({ life: makeLife({ focusJob: 'swordsman' }) })
    const rng = createRng(7)
    let tagged = 0
    for (let i = 0; i < 2000; i++) if (pickEvents(state, content, rng, 1)[0] === 'tagged') tagged++
    expect(tagged / 2000).toBeGreaterThan(0.6)
  })
})
