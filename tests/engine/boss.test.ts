import { describe, expect, it } from 'vitest'
import { availableActions, performAction } from '../../src/engine/actions'
import { bossAhead } from '../../src/engine/boss'
import { rngFromState } from '../../src/engine/rng'
import { deserialize, serialize } from '../../src/platform/save'
import { makeContent, makeLife, makeState } from '../helpers/fixtures'

const sword = { id: 'sword', name: 'Iron Sword', slot: 'weapon' as const, text: '.', price: 20, shop: true, weaponType: 'sword' as const, material: 'iron' as const, grade: 'common' as const, stat: 'str' as const, power: 4 }
const potion = { id: 'potion', name: 'Healing Draught', slot: 'consumable' as const, text: '.', price: 25, shop: true, use: { health: 30 } }
const content = makeContent({
  items: [sword, potion],
  dungeons: [{ ...makeContent().dungeons[0], loot: ['sword'] }, makeContent().dungeons[1]],
})
const stateAt = (floor: number, rngState = 1, extra: Parameters<typeof makeLife>[0] = {}) => makeState({
  rngState,
  life: makeLife({
    age: 20,
    stats: { str: 100, mag: 0, luk: 10 },
    guild: { guildId: 'adventurers', rank: 'F', reputation: 0 },
    dive: { dungeonId: 'test_cave', floor, loot: 0, xp: 0, items: [] },
    deepestFloor: { test_cave: floor },
    ...extra,
  }),
})
const seedFor = (predicate: (roll: number) => boolean) => {
  for (let seed = 1; seed < 10000; seed++) if (predicate(rngFromState(seed).d100())) return seed
  throw new Error('no deterministic seed found')
}

describe('boss encounters', () => {
  it('offers the boss fight and trick before the boss floor and clears it on a win', () => {
    const state = stateAt(4, seedFor((roll) => roll >= 70), { inventory: [{ uid: 'i1', itemId: 'potion', years: 0 }] })
    expect(availableActions(state, content).map((option) => option.action.type)).toEqual([
      'boss_fight', 'boss_trick', 'dive_retreat', 'use_item',
    ])
    expect(bossAhead(state.life, content)?.name).toBe('Cave Warden')
    const result = performAction(state, content, { type: 'boss_fight' })
    expect(result.state.life.flags.boss_test_cave_5).toBe(true)
    expect(result.state.life.dive?.floor).toBe(5)
    expect(result.logs).toContain('You defeated Cave Warden on floor 5!')
    expect(result.state.life.deepestFloor.test_cave).toBe(5)
    expect(bossAhead({
      ...result.state.life,
      dive: { ...result.state.life.dive!, floor: 4 },
    }, content)).toBeUndefined()
    expect(bossAhead(stateAt(4).life, content)?.id).toBe('test_cave_5')
  })

  it('uses the scripted trick check and keeps the boss choice after serialization', () => {
    const state = stateAt(4, seedFor((roll) => roll > 5), { stats: { luk: 100 } })
    const reloaded = deserialize(serialize(state))!
    expect(availableActions(reloaded, content).map((option) => option.action.type)).toContain('boss_trick')
    const result = performAction(reloaded, content, { type: 'boss_trick' })
    expect(result.state.life.flags.boss_test_cave_5).toBe(true)
  })

  it('driven-back boss fights bank the dive, while deadly fights use Second Wind', () => {
    const driven = stateAt(4, seedFor((roll) => roll >= 70), { stats: { str: 0, mag: 0, luk: 0 } })
    const weakBoss = { ...content, bosses: content.bosses.map((boss) => ({ ...boss, power: 50 })) }
    const retreat = performAction(driven, weakBoss, { type: 'boss_fight' })
    expect(retreat.state.life.dive).toBeUndefined()
    expect(retreat.state.life.health).toBeLessThan(100)
    const deadly = stateAt(4, seedFor((roll) => roll <= 19), {
      stats: { str: 0, mag: 0, luk: 0 },
      skills: [{ skillId: 'second_wind', tier: 'unique' }],
    })
    const escape = performAction(deadly, content, { type: 'boss_fight' })
    expect(escape.state.life).toMatchObject({ health: 10, dive: undefined, flags: { second_wind_used: true } })
  })
})

describe('dungeon loot', () => {
  it('finds loot on a cleared floor, banks on retreat, and loses it on death', () => {
    let found: ReturnType<typeof makeState> | undefined
    for (let seed = 1; seed < 10000 && !found; seed++) {
      const state = makeState({
        rngState: seed,
        life: makeLife({
          age: 20, stats: { str: 100 }, guild: { guildId: 'adventurers', rank: 'F', reputation: 0 },
          dive: { dungeonId: 'test_cave', floor: 0, loot: 0, xp: 0, items: [] },
        }),
      })
      const result = performAction(state, content, { type: 'dive_deeper' })
      if (result.state.life.dive?.items.length) found = result.state
    }
    expect(found).toBeDefined()
    expect(found!.life.log.some((entry) => entry.text === 'You found Iron Sword.')).toBe(true)
    const banked = performAction(found!, content, { type: 'dive_retreat' }).state
    expect(banked.life.inventory).toHaveLength(1)
    expect(banked.life.inventory[0].itemId).toBe('sword')

    const doomed = makeState({
      rngState: seedFor((roll) => roll < 10),
      life: makeLife({
        age: 20, stats: { str: 0, mag: 0, luk: 0 },
        dive: { dungeonId: 'test_cave', floor: 0, loot: 0, xp: 0, items: ['sword'] },
      }),
    })
    const lost = performAction(doomed, content, { type: 'dive_deeper' }).state
    expect(lost.life.alive).toBe(false)
    expect(lost.life.inventory).toEqual([])
  })

  it('keeps the first item and sells overflow at half price with exact logs', () => {
    const state = makeState({
      life: makeLife({
        age: 20,
        inventory: Array.from({ length: 19 }, (_, i) => ({ uid: `i${i + 1}`, itemId: 'sword', years: 0 })),
        nextItemUid: 20,
        dive: { dungeonId: 'test_cave', floor: 0, loot: 0, xp: 0, items: ['sword', 'sword', 'sword'] },
      }),
    })
    const result = performAction(state, content, { type: 'dive_retreat' })
    expect(result.state.life.inventory).toHaveLength(20)
    expect(result.state.life.gold).toBe(20)
    expect(result.logs).toEqual([
      'You left Test Cave with 0 gold.',
      'Your bags were full, so you sold Iron Sword for 10 gold.',
      'Your bags were full, so you sold Iron Sword for 10 gold.',
    ])
  })
})
