import { describe, expect, it } from 'vitest'
import { availableActions, performAction } from '../../src/engine/actions'
import { makeContent, makeLife, makeState } from '../helpers/fixtures'

describe('Phase 5B jobs', () => {
  it('lets a level-100 character learn a level-zero job but not gain levels', () => {
    const content = makeContent({
      jobs: [
        { id: 'swordsman', name: 'Swordsman', tier: 'base', maxLevel: 15, primary: 'str', minStats: {}, kind: 'combat', awakenable: true },
        { id: 'mage', name: 'Mage', tier: 'base', maxLevel: 15, primary: 'mag', minStats: {}, kind: 'combat', awakenable: true, caster: true },
        {
          id: 'spellblade', name: 'Spellblade', tier: 'advanced', maxLevel: 10, primary: 'str',
          minStats: { str: 45 }, kind: 'combat', awakenable: true, caster: true,
          requires: { minJobLevel: { swordsman: 10, mage: 5 }, awakened: true },
        },
      ],
    })
    const life = makeLife({
      age: 20,
      raceLevels: 85,
      stats: { str: 50, mag: 50 },
      jobs: [{ jobId: 'swordsman', level: 10 }, { jobId: 'mage', level: 5 }],
      focusJob: 'swordsman',
      magic: { awakened: true, knownSchools: ['flame'], awakenRolls: 0 },
      gold: 500,
    })
    const state = makeState({ life })

    expect(availableActions(state, content).find((option) => option.action.type === 'learn_job' && option.action.job === 'spellblade')?.enabled).toBe(true)
    const learned = performAction(state, content, { type: 'learn_job', job: 'spellblade' }).state
    expect(learned.life.jobs.at(-1)).toEqual({ jobId: 'spellblade', level: 0 })
    expect(learned.life.actionPoints).toBe(2)
    expect(availableActions(learned, content).find((option) => option.action.type === 'level_job')?.reason).toBe('Level budget full')
  })

  it('reports advanced-job prerequisites and focuses a learned job without spending an action point', () => {
    const content = makeContent({
      jobs: [
        { id: 'swordsman', name: 'Swordsman', tier: 'base', maxLevel: 15, primary: 'str', minStats: {}, kind: 'combat', awakenable: true },
        { id: 'spellblade', name: 'Spellblade', tier: 'advanced', maxLevel: 10, primary: 'str', minStats: { str: 45 }, kind: 'combat', awakenable: true, requires: { minJobLevel: { swordsman: 10 } } },
      ],
    })
    const state = makeState({ life: makeLife({ age: 20, jobs: [{ jobId: 'swordsman', level: 9 }], focusJob: 'swordsman', gold: 500 }) })
    expect(availableActions(state, content).find((option) => option.action.type === 'learn_job' && option.action.job === 'spellblade')?.reason).toBe('Needs Swordsman 10')

    const ready = { ...state, life: { ...state.life, jobs: [{ jobId: 'swordsman', level: 10 }, { jobId: 'spellblade', level: 0 }] } }
    const focused = performAction(ready, content, { type: 'focus_job', job: 'spellblade' }).state
    expect(focused.life.focusJob).toBe('spellblade')
    expect(focused.life.actionPoints).toBe(3)
  })
})

describe('Phase 5B paths', () => {
  it('refuses an out-of-order vial without consuming it', () => {
    const content = makeContent({
      items: [
        { id: 'elixir', name: 'Elixir', slot: 'vial', text: '', price: 1, shop: false },
      ],
      paths: ['chronicler', 'masked_one'].map((id) => ({
        id,
        name: id === 'chronicler' ? 'Chronicler' : 'Masked One',
        stat: 'mag' as const,
        text: '',
        steps: [9, 8, 7, 6, 5].map((step) => ({
          step,
          title: `Step ${step}`,
          role: 'Witness',
          roleTags: ['study', 'record'],
          ingredients: ['iron_ore'],
          ...(step === 5 ? { ritual: true } : {}),
        })),
      })),
    })
    const state = makeState({
      life: makeLife({
        inventory: [{ uid: 'v1', itemId: 'elixir', years: 0, arcane: { pathId: 'chronicler', step: 7 } }],
        path: { pathId: 'masked_one', step: 9, digestion: 0 },
        nextItemUid: 2,
      }),
    })
    expect(() => performAction(state, content, { type: 'drink', uid: 'v1' })).toThrow('Your path will not mix')
    expect(state.life.inventory).toHaveLength(1)
  })
})
