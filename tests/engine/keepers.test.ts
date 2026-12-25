import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keeperEvents, keepers } from '../../src/content/keepers'
import { KEEPER_CHANCE, keeperVisit } from '../../src/engine/keepers'
import type { GameState, Life } from '../../src/engine/types'
import { choiceBlockReason } from '../../src/engine/conditions'
import { resolveChoice } from '../../src/engine/resolve'
import { makeLife, makeState } from '../helpers/fixtures'

const content = loadContent()
const world = content.items.filter((i) => i.weaponRank === 'World' || i.gearRank === 'World')
const itemName = (id: string) => content.items.find((i) => i.id === id)!.name

it('gives every world item exactly one Keeper', () => {
  expect(world).toHaveLength(30)
  expect(keepers.map((k) => k.itemId).sort()).toEqual(world.map((i) => i.id).sort())
  expect(new Set(keepers.map((k) => k.name)).size).toBe(30)
})

it('writes each Keeper by hand', () => {
  for (const field of ['meeting', 'again', 'hour', 'accepts', 'refuses', 'falls', 'wins'] as const) {
    // Blank out names so a template with the name swapped counts as a repeat.
    const lines = keepers.map((k) => k[field].replaceAll(k.name, '').replaceAll(itemName(k.itemId), ''))
    expect(new Set(lines).size, field).toBe(30)
  }
})

it('points every Keeper at the Stair', () => {
  for (const k of keepers) expect(k.hour, k.name).toMatch(/\b(stairs?|steps?|staircase)\b/i)
})

it('is stronger than every boss', () => {
  expect(keepers.map((k) => k.power)).toEqual(keepers.map((_, i) => 600 + 10 * i))
  expect(keepers[0]!.power).toBeGreaterThan(Math.max(...content.bosses.map((b) => b.power)))
})

it('keeps world items out of the shop', () => {
  expect(world.filter((i) => i.shop)).toEqual([])
})

it('gives both cards the same four ways out', () => {
  expect(keeperEvents.map((e) => e.id)).toEqual(keepers.flatMap((k) => [`keeper_${k.itemId}`, `keeper_${k.itemId}_again`]))
  for (const k of keepers) for (const suffix of ['', '_again']) {
    const event = content.eventsById.get(`keeper_${k.itemId}${suffix}`)!
    const [ask, bargain, fight, leave] = event.choices
    const known = `keeper_${k.itemId}_known`
    const gone = `keeper_${k.itemId}_gone`
    expect(event).toMatchObject({ title: k.name, text: suffix ? k.again : k.meeting, chainOnly: true, weight: 0, ageRange: [16, 9999] })
    expect(event.choices).toHaveLength(4)
    expect(ask!.outcomes![0]!.effects.deed!.flags).toEqual([known, 'stair_rumoured'])
    expect(bargain).toMatchObject({
      label: `Bargain for ${itemName(k.itemId)} · ten years and 20 health`,
      check: { stat: k.stat, dc: 85 }, requires: { inventorySpace: true, minHealth: 21 },
      success: { log: k.accepts, effects: { gainItem: k.itemId, health: -20, flag: { shortened: true }, deed: { flags: [known, gone] } } },
      failure: { log: k.refuses, effects: { happiness: -3, deed: { flags: [known] } } },
    })
    expect(fight).toMatchObject({
      label: `Fight for ${itemName(k.itemId)}`, fight: { power: k.power }, requires: { inventorySpace: true },
      success: { log: k.falls, effects: { gainItem: k.itemId, kar: -5, deed: { flags: [known, gone] } } },
      failure: { log: k.wins, effects: { deed: { flags: [known] } } },
    })
    expect(leave!.outcomes![0]!.effects.deed!.flags).toEqual([known])
  }
})

const at = (id: string, age: number, over: Partial<Life> = {}, flags: Record<string, boolean> = {}): GameState => {
  const base = makeState({ life: { ...makeLife({ id, age }), ...over } })
  return { ...base, world: { ...base.world, flags } }
}
const ids = Array.from({ length: 10_000 }, (_, i) => `life-${i}-0`)
const meeting = ids.find((id) => keeperVisit(at(id, 40)))!
const goneFlags = (except?: string) =>
  Object.fromEntries(keepers.filter((k) => k.itemId !== except).map((k) => [`keeper_${k.itemId}_gone`, true]))

it('fixes the meeting by the life, so a reload cannot reroll it', () => {
  const state = at(meeting, 40)
  const before = structuredClone(state)
  expect(keeperVisit(structuredClone(state))).toBe(keeperVisit(state))
  expect(state).toEqual(before)
})

it('comes once per life, at an age between 16 and 40', () => {
  const firstAges = ids.filter((id) => keeperVisit(at(id, 40))).map((id) => {
    for (let age = 0; ; age++) if (keeperVisit(at(id, age))) return age
  })
  expect(Math.min(...firstAges)).toBe(16)
  expect(Math.max(...firstAges)).toBe(40)
  expect(keeperVisit(at(meeting, 300))).toBe(keeperVisit(at(meeting, 40)))
  expect(keeperVisit(at(meeting, 40, { flags: { keeper_met: true } }))).toBeUndefined()
})

it('uses the second card once the world knows the Keeper', () => {
  const first = keeperVisit(at(meeting, 40))!
  expect(keeperVisit(at(meeting, 40, {}, { [`${first}_known`]: true }))).toBe(`${first}_again`)
})

it('skips Keepers who are gone or whose item you carry', () => {
  const only = goneFlags('world_sword')
  expect(keeperVisit(at(meeting, 40, {}, only))).toBe('keeper_world_sword')
  expect(keeperVisit(at(meeting, 40, { inventory: [{ uid: 'i1', itemId: 'world_sword', years: 0 }] }, only))).toBeUndefined()
  expect(keeperVisit(at(meeting, 40, {}, goneFlags()))).toBeUndefined()
})

it('chooses about 10% of lives, and every Keeper gets a turn', () => {
  const visits = ids.map((id) => keeperVisit(at(id, 40))).filter((id) => id !== undefined)
  expect(visits.length / ids.length).toBeGreaterThan(KEEPER_CHANCE - 0.01)
  expect(visits.length / ids.length).toBeLessThan(KEEPER_CHANCE + 0.01)
  expect(KEEPER_CHANCE).toBe(0.1)
  expect(new Set(visits).size).toBe(30)
})

it('never lets a bargain cost more health than you have', () => {
  const bargain = content.eventsById.get('keeper_world_sword')!.choices[1]!
  expect(choiceBlockReason(makeLife({ health: 20 }), bargain, content)).toBe('Needs 21 health')
  expect(choiceBlockReason(makeLife({ health: 21 }), bargain, content)).toBeNull()
  const survivors = Array.from({ length: 60 }, (_, i) => resolveChoice(
    { ...makeState({ life: makeLife({ health: 21, stats: { cha: 100 } }), pending: ['keeper_world_sword'] }), rngState: i * 7919 + 1 }, content, 1).state.life)
  expect(survivors.some((life) => life.inventory.length === 1)).toBe(true)
  expect(survivors.every((life) => life.alive)).toBe(true)
})

it('names Keepers correctly in the middle of a sentence', () => {
  const texts = JSON.stringify(keeperEvents.map((e) => e.choices.map((c) => [c.outcomes, c.success, c.failure])))
  expect(texts).not.toMatch(/(Met|asked|left) The /)
})
