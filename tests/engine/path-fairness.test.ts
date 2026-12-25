import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { secondDawn } from '../../src/engine/dawn'
import { pickEnding } from '../../src/engine/death'
import { eligibleEvents } from '../../src/engine/events'
import { costsControl, pathStatus, queueLosingControl } from '../../src/engine/paths'
import { resolveChoice } from '../../src/engine/resolve'
import { reviveLife } from '../../src/engine/revive'
import { makeLife, makeState } from '../helpers/fixtures'

const content = loadContent()
const vial = (step: number, itemId = 'elixir', uid = 'v1') => ({ uid, itemId, years: 0, arcane: { pathId: 'ember', step } })
const known = {
  path_known_ember: true, ritual_ember_5: true, on_path: true,
  ...Object.fromEntries([9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => [`recipe_ember_${n}`, true])),
}
const on = (step: number, extra: object = {}) => makeState({
  life: makeLife({
    age: 30, gold: 5000, actionPoints: 10, sanity: 100, flags: known,
    path: { pathId: 'ember', step, digestion: 100 }, ...extra,
  }),
})
const labels = (state: ReturnType<typeof makeState>, type: string) =>
  availableActions(state, content).filter((option) => option.action.type === type).map((option) => option.label)

describe('Losing control', () => {
  it('warns on a drink that would take sanity to zero, and only then', () => {
    expect(labels(on(3, { sanity: 20, inventory: [vial(2)] }), 'drink')[0]).toContain('This could kill you')
    expect(labels(on(3, { sanity: 21, inventory: [vial(2)] }), 'drink')[0]).not.toContain('This could kill you')
  })

  it('knows which story choices could take sanity to zero', () => {
    const [cover, ask] = content.eventsById.get('power_frayed_mirror')!.choices
    const [flee, examined, pay] = content.eventsById.get('power_church_hunters_quiet_inquest')!.choices
    const { life } = on(7, { sanity: 15 })
    expect([cover!, ask!, flee!, examined!, pay!].map((choice) => costsControl(life, choice))).toEqual([false, true, true, true, false])
    expect(costsControl({ ...life, sanity: 60 }, ask!)).toBe(false)
    expect(costsControl({ ...life, path: undefined }, ask!)).toBe(false)
  })

  it('can happen again after surviving once', () => {
    const first = performAction(on(3, { sanity: 20, inventory: [vial(2)] }), content, { type: 'drink', uid: 'v1' }).state
    expect(first.pending[0]).toBe('path_losing_control')
    expect(queueLosingControl(first)).toEqual(first)
    const survivor = Array.from({ length: 400 }, (_, i) => resolveChoice({ ...first, rngState: i * 7919 + 13 }, content, 0).state)
      .find((state) => state.life.alive)!
    expect(survivor.life.sanity).toBe(30)
    const again = queueLosingControl({ ...survivor, pending: [], life: { ...survivor.life, sanity: 0 } })
    expect(again.pending).toEqual(['path_losing_control'])
  })

  it('gives a survivor from an older save a second footing instead of a sudden death', () => {
    const old = on(3, { sanity: 0, flags: { ...known, path_losing_control_queued: true } })
    const eased = queueLosingControl(old)
    expect(eased.pending).toEqual([])
    expect(eased.life.sanity).toBe(30)
    expect(eased.life.flags.path_losing_control_queued).toBeUndefined()
  })

  it('never queues for the dead, and returns the revived with some sanity', () => {
    const dead = on(3, { sanity: 0, alive: false, deathCause: 'lost_control', cheatSkill: 'second_dawn' })
    expect(queueLosingControl(dead).pending).toEqual([])
    expect(secondDawn(dead, content).life).toMatchObject({ alive: true, sanity: 30 })
    expect(reviveLife(dead).life).toMatchObject({ alive: true, sanity: 30 })
  })

  it('ends in the bell tower even from the last step', () => {
    for (const step of [9, 1, 0]) {
      expect(pickEnding(makeLife({ age: 60, alive: false, deathCause: 'lost_control', path: { pathId: 'ember', step, digestion: 0 } }), content).id)
        .toBe('the_thing_in_the_bell_tower')
    }
  })
})

describe('Clear pathway offers', () => {
  it('says on every discovery card that the other pathways close', () => {
    const cards = content.events.filter((event) => /^power_(discover|legacy)_/.test(event.id))
    expect(cards).toHaveLength(content.paths.length)
    for (const card of cards) expect(card.choices[0]!.label).toContain('closes all other pathways')
  })

  it('stops selling ingredients once the next elixir is brewed', () => {
    expect(labels(on(1), 'source_material')).toHaveLength(3)
    const brewed = on(1, { inventory: [vial(0)] })
    expect(labels(brewed, 'source_material')).toEqual([])
    expect(availableActions(brewed, content).find((option) => option.action.type === 'brew')?.reason).toBe('Already brewed')
    // A leftover from an earlier step is not the next elixir.
    expect(labels(on(1, { inventory: [vial(5)] }), 'source_material')).toHaveLength(3)
  })

  it('treats a pathway inherited by essence as known', () => {
    const heir = makeState({ life: makeLife({ age: 20, gold: 500, actionPoints: 10, inventory: [vial(6, 'essence')] }) })
    expect(labels(heir, 'drink')[0]).toBe('Drink Ember Essence')
    const drunk = performAction(heir, content, { type: 'drink', uid: 'v1' }).state
    expect(drunk.life.flags.path_known_ember).toBe(true)
    // Older saves drank before the flag existed.
    const older = { ...drunk, life: { ...drunk.life, flags: { on_path: true } } }
    for (const state of [drunk, older]) {
      expect(labels(state, 'research')[0]).toMatch(/^Research Ember/)
      expect(eligibleEvents(state, content).filter((event) => event.id.startsWith('power_discover_'))).toEqual([])
    }
  })

  it('does not offer to discover a pathway that is already known', () => {
    const state = makeState({ life: makeLife({ age: 20, flags: { path_known_ember: true } }) })
    expect(eligibleEvents(state, content).filter((event) => event.id.startsWith('power_discover_'))).toEqual([])
  })

  it('names each vial by pathway and step, and pathways by status', () => {
    expect(labels(on(3, { inventory: [vial(2)] }), 'drink')[0]).toMatch(/^Drink Ember Elixir · Step 2 · −20 sanity/)
    const { life } = on(3)
    expect([pathStatus(life, 'ember'), pathStatus(life, 'gambler')]).toEqual(['Step 3', 'Closed'])
    expect(pathStatus(makeLife(), 'ember')).toBe('Undiscovered')
    expect(pathStatus(makeLife({ flags: { path_known_ember: true } }), 'ember')).toBe('Known')
  })

  it('reports what embodying did', () => {
    const { logs } = performAction(on(6, { path: { pathId: 'ember', step: 6, digestion: 30 } }), content, { type: 'embody' })
    expect(logs).toEqual(['You practised your role: Firekeeper. Digestion 40%.'])
  })

  it('promises as many formulas as the clue gives', () => {
    const outcome = content.eventsById.get('power_legacy_abyss')!.choices[0]!.outcomes![0]!
    expect(Object.keys(outcome.effects.flag!).filter((flag) => flag.startsWith('recipe_'))).toHaveLength(5)
    expect(outcome.log).toContain('first five formulas')
  })
})
