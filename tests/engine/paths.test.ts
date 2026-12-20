import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { combatPower } from '../../src/engine/combat'
import { pickEnding } from '../../src/engine/death'
import { continueAsHeir } from '../../src/engine/heir'
import { createRng } from '../../src/engine/rng'
import { resolveChoice } from '../../src/engine/resolve'
import { checkOdds } from '../../src/engine/skills'
import { nextStep, pathBonus, queueLosingControl } from '../../src/engine/paths'
import { advanceYear } from '../../src/engine/year'
import { makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()

describe('Arcane Paths', () => {
  it('brews and drinks the first step without magic, consuming ingredients', () => {
    const state = makeState({
      life: makeLife({
        age: 20,
        magic: { awakened: false, knownSchools: [], awakenRolls: 0 },
        mana: 0,
        manaMax: 0,
        flags: { path_known_chronicler: true, recipe_chronicler_9: true },
        inventory: [{ uid: 'ore', itemId: 'iron_ore', years: 0 }],
        nextItemUid: 2,
      }),
    })
    const brewed = performAction(state, content, { type: 'brew', pathId: 'chronicler' })
    expect(brewed.logs).toEqual(['You brewed the Ink-Touched elixir.'])
    expect(brewed.state.life.inventory).toEqual([
      { uid: 'i2', itemId: 'elixir', years: 0, arcane: { pathId: 'chronicler', step: 9 } },
    ])
    const drunk = performAction(brewed.state, content, { type: 'drink', uid: 'i2' })
    expect(drunk.logs).toEqual(['You drank the elixir. You are now Ink-Touched of the Chronicler.'])
    expect(drunk.state.life).toMatchObject({
      path: { pathId: 'chronicler', step: 9, digestion: 0 },
      sanity: 100,
      flags: { on_path: true },
    })
    expect(nextStep(drunk.state.life)).toBe(8)
  })

  it('refuses out-of-order, mixed-path and unritualized vials without consuming them', () => {
    const vial = { uid: 'v1', itemId: 'elixir', years: 0, arcane: { pathId: 'chronicler', step: 7 } }
    const outOfOrder = makeState({ life: makeLife({
      path: { pathId: 'chronicler', step: 9, digestion: 0 }, inventory: [vial], nextItemUid: 2,
    }) })
    expect(availableActions(outOfOrder, content).find((option) => option.action.type === 'drink')?.reason).toBe('Needs Step 8')
    expect(() => performAction(outOfOrder, content, { type: 'drink', uid: 'v1' })).toThrow('Needs Step 8')
    expect(outOfOrder.life.inventory).toHaveLength(1)

    const mixed = makeState({ life: makeLife({
      path: { pathId: 'masked_one', step: 9, digestion: 0 }, inventory: [vial], nextItemUid: 2,
    }) })
    expect(() => performAction(mixed, content, { type: 'drink', uid: 'v1' })).toThrow('Your path will not mix')

    const ritual = makeState({ life: makeLife({
      path: { pathId: 'chronicler', step: 6, digestion: 0 },
      inventory: [{ ...vial, arcane: { pathId: 'chronicler', step: 5 } }],
      nextItemUid: 2,
    }) })
    expect(() => performAction(ritual, content, { type: 'drink', uid: 'v1' })).toThrow('Needs a ritual')
    expect(ritual.life.inventory).toHaveLength(1)
  })

  it('embodies and digests tagged events, and adds path power to combat and matching checks', () => {
    const life = makeLife({
      age: 20,
      path: { pathId: 'chronicler', step: 7, digestion: 0 },
      sanity: 95,
    })
    const embodied = performAction(makeState({ life }), content, { type: 'embody' }).state.life
    expect(embodied.path?.digestion).toBe(10)
    const tagged = { ...content.events[0], id: 'phase5b_tagged', tags: ['record'] }
    const eventContent = { ...content, events: [...content.events, tagged], eventsById: new Map([...content.eventsById, [tagged.id, tagged]]) }
    const resolved = resolveChoice(makeState({ life: embodied, pending: [tagged.id] }), eventContent, 0).state.life
    expect(resolved.path?.digestion).toBe(25)
    const base = makeLife({ path: undefined })
    expect(pathBonus(life)).toBe(12)
    expect(combatPower(life, content) - combatPower(base, content)).toBe(12)
    expect(checkOdds(life, { stat: 'mag', dc: 50 }, content)).toBeGreaterThan(checkOdds(base, { stat: 'mag', dc: 50 }, content))
  })

  it('queues Losing Control once at zero sanity and resolves both outcomes', () => {
    const life = makeLife({
      age: 20,
      path: { pathId: 'chronicler', step: 9, digestion: 0 },
      sanity: 19,
      inventory: [{ uid: 'v1', itemId: 'elixir', years: 0, arcane: { pathId: 'chronicler', step: 8 } }],
      nextItemUid: 2,
    })
    const drank = performAction(makeState({ life }), content, { type: 'drink', uid: 'v1' }).state
    expect(drank.life.sanity).toBe(0)
    expect(drank.pending[0]).toBe('path_losing_control')
    expect(queueLosingControl(drank)).toEqual(drank)

    const passingSeed = Array.from({ length: 1000 }, (_, i) => i + 1).find((seed) => createRng(seed).d100() >= 89)!
    const survivor = resolveChoice({ ...drank, rngState: createRng(passingSeed).state() }, content, 0).state
    expect(survivor.life).toMatchObject({ sanity: 30, flags: { soul_shaken: true, path_losing_control_queued: true } })
    expect(queueLosingControl(survivor)).toEqual(survivor)

    const failureSeed = Array.from({ length: 1000 }, (_, i) => i + 1).find((seed) => {
      const rng = createRng(seed)
      const roll = rng.d100()
      return roll > 5 && roll < 96
    })!
    const lost = resolveChoice({
      ...drank,
      life: { ...drank.life, stats: { ...drank.life.stats, luk: 0 }, cheatSkill: 'none', skills: [] },
      rngState: createRng(failureSeed).state(),
    }, content, 0).state.life
    expect(lost).toMatchObject({ alive: false, deathCause: 'lost_control' })
    expect(pickEnding(lost, content).id).toBe('the_thing_in_the_bell_tower')
  })

  it('recovers sanity by five per tap at full digestion', () => {
    const state = makeState({ life: makeLife({
      age: 20, path: { pathId: 'chronicler', step: 8, digestion: 100 }, sanity: 40,
    }) })
    expect(advanceYear(state, content).life.sanity).toBe(45)
  })

  it('inherits an essence alongside a soul-forged weapon and drinks it at sanity 60', () => {
    const child = makePerson({ id: 'child', role: 'child', bornAt: -8 })
    const parent = makeLife({
      alive: false,
      age: 80,
      path: { pathId: 'ember', step: 6, digestion: 80 },
      inventory: [
        { uid: 'weapon', itemId: 'iron_short_sword', years: 20, soulName: 'Kindling' },
      ],
      equipped: { weapon: 'weapon' },
      people: [child],
    })
    const ended = makeState({ life: parent, endingId: 'ordinary_life' })
    const heir = continueAsHeir(ended, child.id, content)
    expect(heir.life.inventory.map((item) => item.itemId)).toEqual(['iron_short_sword', 'essence'])
    expect(heir.life.inventory[1].arcane).toEqual({ pathId: 'ember', step: 6 })
    expect(heir.life.log[0].text.indexOf('You carry Kindling.')).toBeLessThan(heir.life.log[0].text.indexOf("Your parent's power waits in a vial."))
    const drank = performAction(heir, content, { type: 'drink', uid: heir.life.inventory[1].uid }).state.life
    expect(drank).toMatchObject({ path: { pathId: 'ember', step: 6, digestion: 0 }, sanity: 60 })
  })
})
