import { describe, expect, it } from 'vitest'
import { availableActions, performAction, type Action } from '../../src/engine/actions'
import { createRng } from '../../src/engine/rng'
import { advanceYear } from '../../src/engine/year'
import { newGame } from '../../src/engine/life'
import type { GameState } from '../../src/engine/types'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'

const content = makeContent({
  races: [
    { id: 'human', name: 'Human', family: 'kin', lifespan: 75, raceLevels: 0, statMods: {}, weight: 1 },
    { id: 'elf', name: 'Elf', family: 'kin', lifespan: 500, raceLevels: 0, statMods: {}, weight: 1 },
  ],
  events: [makeEvent({ id: 'e1' })],
})

/** A seed whose first d100 is above 5, so mag 100 at rank 0 (dc 10) always passes. */
function passSeed(): number {
  for (let s = 1; s < 1000; s++) if (createRng(s).d100() > 5) return s
  throw new Error('no seed')
}
/** A seed whose first d100 is 6..95, so mag 0 at rank 4 (needs 100) always fails. */
function failSeed(): number {
  for (let s = 1; s < 1000; s++) {
    const n = createRng(s).d100()
    if (n > 5 && n < 96) return s
  }
  throw new Error('no seed')
}

const at = (life: Parameters<typeof makeLife>[0], extra: Partial<GameState> = {}) =>
  makeState({ life: makeLife({enrollment:'flame',...life}), ...extra })
const option = (s: GameState, a: Action) =>
  availableActions(s, content).find((o) => JSON.stringify(o.action) === JSON.stringify(a))

describe('availableActions', () => {
  it('lists actions in menu order', () => {
    const s = at({ age: 20, jobs: [{ jobId: 'mage', level: 1 }], focusJob: 'mage', mastery: { flame: { rank: 0, progress: 100 } } })
    expect(availableActions(s, content).map((o) => o.action.type)).toEqual([
      'train_mana', 'train_stat', 'train_stat', 'train_stat', 'train_stat', 'study', 'enroll', 'trial', 'level_job', 'train_class',
      'learn_job', 'learn_job', 'focus_job', 'rest',
      'pray', 'defy', 'bargain',
      'join_guild', 'join_guild', 'duel', 'dive', 'dive', 'meet',
      'travel', 'travel', 'travel', 'travel', 'travel',
    ])
  })
  it('only offers a trial at progress 100', () => {
    expect(option(at({ age: 20, mastery: { flame: { rank: 0, progress: 99 } } }), { type: 'trial', school: 'flame' })).toBeUndefined()
    expect(option(at({ age: 20, mastery: { flame: { rank: 0, progress: 100 } } }), { type: 'trial', school: 'flame' })?.enabled).toBe(true)
  })
  it('disables everything with 0 action points', () => {
    const opts = availableActions(at({ age: 20, actionPoints: 0 }), content)
    expect(opts.every((o) => !o.enabled && (o.action.type==='enroll'?o.reason?.includes('Graduate'):o.reason === 'No action points left'))).toBe(true)
  })
  it('disables everything while an event is pending', () => {
    const opts = availableActions(at({ age: 20 }, { pending: ['e1'] }), content)
    expect(opts.every((o) => !o.enabled && o.reason === 'Finish the event first')).toBe(true)
  })
  it('disables everything when the life is over', () => {
    const opts = availableActions(at({ age: 20, alive: false }), content)
    expect(opts.every((o) => !o.enabled && o.reason === 'Life is over')).toBe(true)
  })
  it('age gates', () => {
    const baby = at({ age: 0 })
    expect(option(baby, { type: 'train_mana' })?.reason).toBe('Too young · from age 1')
    expect(option(baby, { type: 'rest' })?.enabled).toBe(true)
    expect(option(at({ age: 3 }), { type: 'train_stat', stat: 'str' })?.reason).toBe('Too young · from age 4')
    expect(option(at({ age: 4 }), { type: 'study', school: 'flame' })?.reason).toBe('Too young · from age 5')
    expect(option(at({ age: 5 }), { type: 'study', school: 'flame' })?.enabled).toBe(true)
    expect(option(at({ age: 5, enrollment:'tempest' }), { type: 'study', school: 'tempest' })?.reason).toBe('Too young · from age 6')
  })
  it('level job is disabled at the job top level or character level 100', () => {
    expect(option(at({ age: 20, jobs: [{ jobId: 'mage', level: 15 }], focusJob: 'mage' }), { type: 'level_job' })?.reason).toBe('Max level')
    expect(option(at({ age: 20, raceLevels: 90, jobs: [{ jobId: 'mage', level: 10 }], focusJob: 'mage' }), { type: 'level_job' })?.reason).toBe('Level budget full')
    expect(option(at({ age: 20, jobs: [{ jobId: 'mage', level: 14 }], focusJob: 'mage' }), { type: 'level_job' })?.enabled).toBe(true)
  })
  it('level job needs a job', () => {
    expect(option(at({ age: 20 }), { type: 'level_job' })?.reason).toBe('No job yet')
  })
  it('study at progress 100 asks for the trial', () => {
    expect(option(at({ age: 20, mastery: { flame: { rank: 0, progress: 100 } } }), { type: 'study', school: 'flame' })?.reason).toBe('Take the trial first')
  })
  it('martial rank 5 is the top', () => {
    const s = at({ age: 20, enrollment:'tempest', mastery: { tempest: { rank: 5, progress: 100 } } })
    expect(option(s, { type: 'trial', school: 'tempest' })).toBeUndefined()
    expect(option(s, { type: 'study', school: 'tempest' })?.reason).toBe('Already at the top rank')
  })
})

describe('performAction', () => {
  it('baby mana training is tripled', () => {
    const out = performAction(at({ age: 2, stats: { mag: 40 }, mana: 9, manaMax: 9 }), content, { type: 'train_mana' })
    expect(out.state.life.manaMax).toBe(21)
    expect(out.state.life.actionPoints).toBe(2)
    expect(out.logs).toEqual(['You trained your mana (+12 max).'])
    expect(out.state.life.log.at(-1)).toEqual({ age: 2, text: 'You trained your mana (+12 max).' })
  })
  it('adult mana training', () => {
    expect(performAction(at({ age: 20, stats: { mag: 40 } }), content, { type: 'train_mana' }).state.life.manaMax).toBe(10)
  })
  it('stat training', () => {
    const out = performAction(at({ age: 20, stats: { str: 10 } }), content, { type: 'train_stat', stat: 'str' })
    expect(out.state.life.stats.str).toBe(16)
    expect(out.logs).toEqual(['You trained Strength (+6).'])
  })
  it('study accumulates and caps at 100', () => {
    let s = at({ age: 20, stats: { mag: 100 } })
    s = performAction(s, content, { type: 'study', school: 'flame' }).state
    expect(s.life.mastery.flame).toEqual({ rank: 0, progress: 30 })
    s = { ...s, life: { ...s.life, actionPoints: 3, mastery: { flame: { rank: 0, progress: 80 } } } }
    const out = performAction(s, content, { type: 'study', school: 'flame' })
    expect(out.state.life.mastery.flame).toEqual({ rank: 0, progress: 100 })
    expect(out.logs).toEqual(['You studied Flame (100/100).'])
  })
  it('throws for a disabled action', () => {
    expect(() => performAction(at({ age: 4 }), content, { type: 'study', school: 'flame' })).toThrow('Too young')
    expect(() => performAction(at({ age: 20, actionPoints: 0 }), content, { type: 'rest' })).toThrow('No action points left')
    expect(() => performAction(at({ age: 20 }), content, { type: 'study', school: 'nope' })).toThrow('Unknown action')
  })
  it('a passed trial ranks up and learns a technique', () => {
    const s = at({ age: 20, stats: { mag: 100 }, mastery: { flame: { rank: 0, progress: 100 } } }, { rngState: createRng(passSeed()).state() })
    const out = performAction(s, content, { type: 'trial', school: 'flame' })
    expect(out.state.life.mastery.flame).toEqual({ rank: 1, progress: 0 })
    expect(out.state.life.techniques).toEqual(['ember_spark'])
    expect(out.logs).toEqual(['You passed the trial: Flame Apprentice!', 'You learned Ember Spark.'])
    expect(out.state.rngState).not.toBe(s.rngState)
  })
  it('a failed trial drops progress to 50', () => {
    const s = at({ age: 20, stats: { mag: 0, luk: 0 }, mastery: { flame: { rank: 4, progress: 100 } }, techniques: ['ember_spark'] }, { rngState: createRng(failSeed()).state() })
    const out = performAction(s, content, { type: 'trial', school: 'flame' })
    expect(out.state.life.mastery.flame).toEqual({ rank: 4, progress: 50 })
    expect(out.logs).toEqual(['You failed the Archmage trial. Not this time.'])
  })
  it('a paid contract grants half XP and wages', () => {
    const s = at({ age: 20, stats: { mag: 40 }, jobs: [{ jobId: 'mage', level: 1 }], focusJob: 'mage', xp: 80 })
    const out = performAction(s, content, { type: 'level_job' }).state.life
    expect(out.jobs[0].level).toBe(2)
    expect(out.xp).toBe(10)
    expect(out.gold - s.life.gold).toBe(8)
  })
  it('rest heals', () => {
    const out = performAction(at({ age: 20, health: 50, happiness: 50 }), content, { type: 'rest' }).state.life
    expect([out.health, out.happiness, out.actionPoints]).toEqual([60, 55, 2])
  })
  it('only the trial touches the rng', () => {
    const s = at({ age: 20 })
    expect(performAction(s, content, { type: 'rest' }).state.rngState).toBe(s.rngState)
  })
  it('is deterministic', () => {
    const s = at({ age: 20, stats: { mag: 50 }, mastery: { flame: { rank: 2, progress: 100 } } })
    expect(performAction(s, content, { type: 'trial', school: 'flame' })).toEqual(performAction(s, content, { type: 'trial', school: 'flame' }))
  })
})

describe('year refresh', () => {
  it('an elf 10-year tap refills action points and mana', () => {
    const s = at({ raceId: 'elf', age: 20, actionPoints: 0, mana: 1, manaMax: 30 })
    const out = advanceYear(s, content)
    expect(out.life.age).toBe(30)
    expect(out.life.actionPoints).toBe(13)
    expect(out.life.mana).toBe(30)
  })
  it('newGame starts with full points and hidden, unawakened mana', () => {
    const g = newGame(5, { ...content, skills: [{ id: 'c1', name: 'C', tier: 'unique', text: '.', cheat: true }] })
    expect(g.life.actionPoints).toBe(3)
    expect(g.life.magic.awakened).toBe(false)
    expect(g.life.manaMax).toBe(0)
    expect(g.life.mana).toBe(0)
    expect(g.life.mastery).toEqual({})
  })
})
