import { describe, expect, it } from 'vitest'
import { resolveChoice } from '../../src/engine/resolve'
import { createRng } from '../../src/engine/rng'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'

// A seed whose first d100 is 6..95, so a huge bonus always succeeds and a huge penalty always fails.
function midSeed(): number {
  for (let s = 1; s < 1000; s++) {
    const n = createRng(s).d100()
    if (n >= 6 && n <= 95) return s
  }
  throw new Error('no seed')
}

const setup = (event = makeEvent(), stateOver = {}) =>
  makeState({ pending: [event.id], rngState: midSeed(), ...stateOver })

describe('resolveChoice', () => {
  it('check success applies success effects, failure applies failure effects', () => {
    const event = makeEvent({
      choices: [
        {
          label: 'Try',
          check: { stat: 'str', dc: 0, bonus: 1000 },
          success: { effects: { gold: 5 }, log: 'You won.' },
          failure: { effects: { gold: 9 } },
        },
        {
          label: 'Fail',
          check: { stat: 'str', dc: 0, bonus: -1000 },
          success: { effects: { gold: 5 } },
          failure: { effects: { health: -10 }, log: 'You lost.' },
        },
      ],
    })
    const content = makeContent({ events: [event] })
    const win = resolveChoice(setup(event), content, 0)
    expect(win.state.life.gold).toBe(5)
    expect(win.logs).toEqual(['You won.'])
    const lose = resolveChoice(setup(event), content, 1)
    expect(lose.state.life.health).toBe(70)
    expect(lose.state.life.gold).toBe(0)
    expect(lose.logs).toEqual(['You lost.'])
  })

  it('a check branch that is absent applies nothing', () => {
    const event = makeEvent({
      choices: [{ label: 'x', check: { stat: 'str', dc: 0, bonus: -1000 }, success: { effects: { gold: 5 } } }],
    })
    const r = resolveChoice(setup(event), makeContent({ events: [event] }), 0)
    expect(r.state.life.gold).toBe(0)
    expect(r.logs).toEqual([])
  })

  it('outcome chances [1, 0] always pick the first', () => {
    const event = makeEvent({
      choices: [
        {
          label: 'x',
          outcomes: [
            { chance: 1, effects: { gold: 1 }, log: 'first' },
            { chance: 0, effects: { gold: 100 } },
          ],
        },
      ],
    })
    const content = makeContent({ events: [event] })
    for (let seed = 1; seed <= 20; seed++) {
      const r = resolveChoice(setup(event, { rngState: seed }), content, 0)
      expect(r.state.life.gold).toBe(1)
      expect(r.logs).toEqual(['first'])
    }
  })

  it('marks seen, removes from pending, sets cooldown, logs with current age, advances rng', () => {
    const event = makeEvent({
      cooldown: 3,
      choices: [{ label: 'x', outcomes: [{ chance: 1, effects: {}, log: 'hi' }] }],
    })
    const state = setup(event, { life: makeLife({ age: 10 }) })
    const r = resolveChoice(state, makeContent({ events: [event] }), 0)
    expect(r.state.pending).toEqual([])
    expect(r.state.life.seenEvents).toContain('e1')
    expect(r.state.life.cooldowns.e1).toBe(13)
    expect(r.state.life.log).toEqual([{ age: 10, text: 'hi' }])
    expect(r.state.rngState).not.toBe(state.rngState)
    expect(state.pending).toEqual(['e1'])
    expect(state.life.log).toEqual([])
  })

  it('queues a chain at age + inYears', () => {
    const event = makeEvent({
      choices: [{ label: 'x', outcomes: [{ chance: 1, effects: { chainEvent: { id: 'next', inYears: 2 } } }] }],
    })
    const r = resolveChoice(setup(event, { life: makeLife({ age: 7 }) }), makeContent({ events: [event] }), 0)
    expect(r.state.chains).toEqual([{ id: 'next', atAge: 9 }])
  })

  it('death effect marks the life dead with a cause', () => {
    const event = makeEvent({
      choices: [{ label: 'x', outcomes: [{ chance: 1, effects: { death: { cause: 'a dragon' } } }] }],
    })
    const r = resolveChoice(setup(event), makeContent({ events: [event] }), 0)
    expect(r.state.life.alive).toBe(false)
    expect(r.state.life.deathCause).toBe('a dragon')
  })

  it('unlockEnding is stored as a life flag', () => {
    const event = makeEvent({
      choices: [{ label: 'x', outcomes: [{ chance: 1, effects: { unlockEnding: 'hero' } }] }],
    })
    const r = resolveChoice(setup(event), makeContent({ events: [event] }), 0)
    expect(r.state.life.flags.ending_hero).toBe(true)
  })

  it('xp is applied once, through gainXp', () => {
    const event = makeEvent({
      choices: [{ label: 'x', outcomes: [{ chance: 1, effects: { xp: 50 } }] }],
    })
    const life = makeLife({ jobs: [{ jobId: 'swordsman', level: 1 }], focusJob: 'swordsman' })
    const r = resolveChoice(setup(event, { life }), makeContent({ events: [event] }), 0)
    expect(r.state.life.xp).toBe(50)
  })

  it('is deterministic for the same state and choice', () => {
    const event = makeEvent({
      choices: [
        {
          label: 'x',
          outcomes: [
            { chance: 1, effects: { gold: 1 } },
            { chance: 1, effects: { gold: 2 } },
          ],
        },
      ],
    })
    const content = makeContent({ events: [event] })
    const state = setup(event)
    expect(resolveChoice(state, content, 0)).toEqual(resolveChoice(state, content, 0))
  })

  it('throws on empty pending and bad index', () => {
    const content = makeContent({ events: [makeEvent()] })
    expect(() => resolveChoice(makeState(), content, 0)).toThrow('no pending event')
    expect(() => resolveChoice(setup(), content, 5)).toThrow('bad choice')
    expect(() => resolveChoice(setup(), content, -1)).toThrow('bad choice')
  })
})

describe('locked choices', () => {
  const ev = makeEvent({
    id: 'spell',
    choices: [
      { label: 'Cast', manaCost: 3, outcomes: [{ chance: 1, effects: { happiness: 1 } }] },
      { label: 'Walk away', outcomes: [{ chance: 1, effects: {} }] },
    ],
  })
  const content = makeContent({ events: [ev] })
  it('refuses a locked choice and leaves state untouched', () => {
    const s = makeState({ life: makeLife({ mana: 2, manaMax: 6 }), pending: ['spell'] })
    const before = JSON.stringify(s)
    expect(() => resolveChoice(s, content, 0)).toThrow('choice unavailable: Needs 3 mana')
    expect(JSON.stringify(s)).toBe(before)
  })
  it('spends manaCost on an available choice', () => {
    const s = makeState({ life: makeLife({ mana: 5, manaMax: 6, happiness: 50 }), pending: ['spell'] })
    const out = resolveChoice(s, content, 0).state
    expect(out.life.mana).toBe(2)
    expect(out.life.happiness).toBe(51)
    expect(out.pending).toEqual([])
  })
})
