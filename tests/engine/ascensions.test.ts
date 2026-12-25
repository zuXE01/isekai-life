import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { pickEnding } from '../../src/engine/death'
import { raceName } from '../../src/engine/evolution'
import { createRng } from '../../src/engine/rng'
import { resolveChoice } from '../../src/engine/resolve'
import { makeLife, makeState } from '../helpers/fixtures'
import { advanceYear } from '../../src/engine/year'

const content = loadContent()

const eventFor = (_id: string, life: ReturnType<typeof makeLife>, seed = 1) =>
  advanceYear(makeState({ life, rngState: createRng(seed).state() }), content)

describe('the three late-life Ascensions', () => {
  it('offers the Hero’s Calling only at its full thresholds and gives its ending priority', () => {
    const qualified = makeLife({
      age: 30,
      stats: { kar: 70 },
      jobs: [{ jobId: 'hero', level: 0 }],
      flags: { slew_calamity: true },
    })
    expect(eventFor('ascend_heros_calling', { ...qualified, stats: { ...qualified.stats, kar: 69 } }).pending).not.toContain('ascend_heros_calling')
    const offered = eventFor('ascend_heros_calling', qualified)
    expect(offered.pending[0]).toBe('ascend_heros_calling')
    const ascended = resolveChoice(offered, content, 0).state
    expect(ascended.life.flags.ascended_hero).toBe(true)
    expect(pickEnding({ ...ascended.life, alive: false }, content).id).toBe('the_hero_who_answered')
  })

  it('requires all dungeon cores and karma −70 for the Crowning', () => {
    const qualified = makeLife({
      age: 30,
      stats: { kar: -70, str: 100 },
      flags: {
        conquered_mossgrave_hollow: true,
        conquered_drowned_archive: true,
        conquered_cinderdeep: true,
      },
    })
    expect(eventFor('ascend_crowning', { ...qualified, stats: { ...qualified.stats, kar: -69 } }).pending).not.toContain('ascend_crowning')
    expect(eventFor('ascend_crowning', { ...qualified, flags: { ...qualified.flags, conquered_cinderdeep: false } }).pending).not.toContain('ascend_crowning')
    const seed = Array.from({ length: 1000 }, (_, i) => i + 1).find((candidate) => createRng(candidate).d100() > 5)!
    const offered = eventFor('ascend_crowning', qualified, seed)
    expect(offered.pending[0]).toBe('ascend_crowning')
    const crowned = resolveChoice(offered, content, 0).state
    expect(crowned.life).toMatchObject({
      stats: { str: 100, mag: 20 },
      flags: { demon_sovereign: true, soul_shaken: true },
    })
    expect(raceName(crowned.life, content)).toBe('Demon Sovereign')
    expect(pickEnding({ ...crowned.life, alive: false }, content).id).toBe('the_demon_sovereign')
  })

  it('dies on a failed Crowning, and ageless aging still removes health afterward', () => {
    const qualified = makeLife({
      age: 30,
      stats: { kar: -70, str: 0 },
      flags: {
        conquered_mossgrave_hollow: true,
        conquered_drowned_archive: true,
        conquered_cinderdeep: true,
      },
    })
    const failureSeed = Array.from({ length: 1000 }, (_, i) => i + 1).find((candidate) => {
      const natural = createRng(candidate).d100()
      return natural > 5 && natural < 96
    })!
    const offered = eventFor('ascend_crowning', qualified)
    const failed = resolveChoice({
      ...offered,
      pending: ['ascend_crowning'],
      rngState: createRng(failureSeed).state(),
    }, content, 0).state.life
    expect(failed).toMatchObject({ alive: false, deathCause: 'crowning' })
    expect(pickEnding(failed, content).id).toBe('the_demon_sovereign')

    const demon = makeLife({
      age: 200,
      health: 100,
      flags: { demon_sovereign: true },
    })
    const aged = advanceYear(makeState({ life: demon }), content)
    expect(aged.life.health).toBe(95)
    expect(aged.life.alive).toBe(true)
  })

  it('requires Radiance 6, karma 60 and age 40 for Saint, and honors its ending', () => {
    const qualified = makeLife({
      age: 40,
      stats: { kar: 60 },
      mastery: { radiance: { rank: 6, progress: 0 } },
    })
    expect(eventFor('ascend_saint', { ...qualified, age: 38 }).pending).not.toContain('ascend_saint')
    expect(eventFor('ascend_saint', { ...qualified, stats: { ...qualified.stats, kar: 59 } }).pending).not.toContain('ascend_saint')
    expect(eventFor('ascend_saint', { ...qualified, mastery: { radiance: { rank: 5, progress: 0 } } }).pending).not.toContain('ascend_saint')
    const offered = eventFor('ascend_saint', qualified)
    expect(offered.pending[0]).toBe('ascend_saint')
    const saint = resolveChoice(offered, content, 0).state
    expect(pickEnding({ ...saint.life, alive: false }, content).id).toBe('the_saint_of_small_mercies')
  })

  it('offers apex jobs only after their job, karma and magic-mastery thresholds', () => {
    const path = eventFor('power_apex_hero_spellblade', makeLife({
      age: 30, stats: { kar: 50 }, jobs: [{ jobId: 'spellblade', level: 10 }],
    }))
    expect(path.pending[0]).toBe('power_apex_hero_spellblade')
    const sage = eventFor('power_apex_sage', makeLife({
      age: 30,
      jobs: [{ jobId: 'mage', level: 15 }],
      mastery: { flame: { rank: 5, progress: 0 } },
    }))
    expect(sage.pending[0]).toBe('power_apex_sage')
  })
})
