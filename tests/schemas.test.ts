import { describe, expect, it } from 'vitest'
import { GameEventSchema, ChoiceSchema, RaceSchema } from '../src/schemas/content'
import { GameStateSchema } from '../src/schemas/state'
import type { GameState, GameEvent } from '../src/engine/types'

const event: GameEvent = {
  id: 'ev_001',
  title: 'A Strange Stone',
  text: 'You find a glowing stone.',
  ageRange: [3, 10],
  weight: 5,
  once: true,
  requires: { minStat: { mag: 5 }, notFlag: ['cursed'] },
  choices: [
    {
      label: 'Touch it',
      check: { stat: 'mag', dc: 20 },
      success: { effects: { mag: 2, xp: 5 }, log: 'It hums.' },
      failure: { effects: { health: -5 } },
    },
    { label: 'Leave', outcomes: [{ chance: 1, effects: { happiness: -1 } }] },
  ],
}

const state: GameState = {
  version: 1,
  seed: 42,
  rngState: 123456,
  life: {
    id: 'life_1',
    name: 'Alden',
    sex: 'm',
    raceId: 'kin',
    raceLevels: 1,
    age: 0,
    alive: true,
    origin: { earthDeath: 'bus', kingdom: 'Varnoth', familyTier: 'peasant' },
    stats: { str: 10, mag: 10, cha: 10, luk: 10, kar: 0 },
    health: 100,
    happiness: 50,
    gold: 0,
    cheatSkill: 'sk_1',
    jobs: [],
    xp: 0,
    skills: [{ skillId: 'sk_1', tier: 'unique' }],
    flags: { a: true, b: 2 },
    cooldowns: {},
    seenEvents: [],
    log: [{ age: 0, text: 'Born.' }],
  },
  meta: { endingsUnlocked: [], recentEvents: [], totalLives: 0 },
  pending: [],
  chains: [],
}

describe('schemas', () => {
  it('parses a valid event', () => {
    expect(GameEventSchema.parse(event)).toEqual(event)
  })
  it('rejects a choice with both check and outcomes', () => {
    const bad = { label: 'x', check: { stat: 'str', dc: 1 }, success: { effects: {} }, outcomes: [{ chance: 1, effects: {} }] }
    expect(ChoiceSchema.safeParse(bad).success).toBe(false)
  })
  it('rejects a choice with neither check nor outcomes', () => {
    expect(ChoiceSchema.safeParse({ label: 'x' }).success).toBe(false)
  })
  it('rejects empty choices', () => {
    expect(GameEventSchema.safeParse({ ...event, choices: [] }).success).toBe(false)
  })
  it('rejects negative or non-finite weights and chances', () => {
    expect(GameEventSchema.safeParse({ ...event, weight: -1 }).success).toBe(false)
    expect(GameEventSchema.safeParse({ ...event, weight: Infinity }).success).toBe(false)
    const c = { label: 'x', outcomes: [{ chance: -0.1, effects: {} }] }
    expect(ChoiceSchema.safeParse(c).success).toBe(false)
    expect(RaceSchema.safeParse({ id: 'r', name: 'R', family: 'kin', lifespan: 80, raceLevels: 1, statMods: {}, weight: -2 }).success).toBe(false)
  })
  it('round-trips a GameState through JSON', () => {
    expect(GameStateSchema.parse(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })

  describe('bounds', () => {
    const bad = (mut: (l: any) => void) => {
      const s: any = JSON.parse(JSON.stringify(state))
      mut(s.life)
      return GameStateSchema.safeParse(s).success
    }
    it('rejects out-of-range saved values', () => {
      expect(bad((l) => (l.stats.str = 101))).toBe(false)
      expect(bad((l) => (l.stats.kar = -101))).toBe(false)
      expect(bad((l) => (l.health = 101))).toBe(false)
      expect(bad((l) => (l.gold = -1))).toBe(false)
      expect(bad((l) => (l.jobs = [{ jobId: 'j', level: 16 }]))).toBe(false)
    })
    it('rejects a level budget over 100', () => {
      expect(bad((l) => {
        l.raceLevels = 15
        l.jobs = [{ jobId: 'a', level: 15 }, { jobId: 'b', level: 15 }, { jobId: 'c', level: 15 }, { jobId: 'd', level: 15 }, { jobId: 'e', level: 15 }, { jobId: 'f', level: 11 }]
      })).toBe(false)
      expect(bad((l) => {
        l.raceLevels = 15
        l.jobs = [{ jobId: 'a', level: 15 }, { jobId: 'b', level: 15 }, { jobId: 'c', level: 15 }, { jobId: 'd', level: 15 }, { jobId: 'e', level: 15 }, { jobId: 'f', level: 10 }]
      })).toBe(true)
    })
    it('rejects ageRange min > max', () => {
      expect(GameEventSchema.safeParse({ ...event, ageRange: [10, 5] }).success).toBe(false)
    })
  })
})
