import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keeperEvents, keepers } from '../../src/content/keepers'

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
      check: { stat: k.stat, dc: 85 }, requires: { inventorySpace: true },
      success: { log: k.accepts, effects: { gainItem: k.itemId, health: -20, flag: { shortened: true }, deed: { flags: [known, gone] } } },
      failure: { log: k.refuses, effects: { happiness: -3, deed: { flags: [known] } } },
    })
    expect(fight).toMatchObject({
      fight: { power: k.power }, requires: { inventorySpace: true },
      success: { log: k.falls, effects: { gainItem: k.itemId, kar: -5, deed: { flags: [known, gone] } } },
      failure: { log: k.wins, effects: { deed: { flags: [known] } } },
    })
    expect(leave!.outcomes![0]!.effects.deed!.flags).toEqual([known])
  }
})
