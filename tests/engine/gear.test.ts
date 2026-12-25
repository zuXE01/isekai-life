import { describe, expect, it } from 'vitest'
import { AP_COST, availableActions, performAction, shopStock } from '../../src/engine/actions'
import { armorGuard, addItem, effectiveStat, reduceLoss, weaponPower } from '../../src/engine/gear'
import { combatPower } from '../../src/engine/combat'
import { rollCheck } from '../../src/engine/checks'
import type { Rng } from '../../src/engine/rng'
import { makeContent, makeLife, makeState } from '../helpers/fixtures'

const items = [
  { id: 'iron_sword', name: 'Iron Sword', slot: 'weapon' as const, text: '.', price: 26, shop: true, weaponType: 'sword' as const, material: 'iron' as const, grade: 'common' as const, stat: 'str' as const, power: 4 },
  { id: 'steel_blade', name: 'Steel Blade', slot: 'weapon' as const, text: '.', price: 90, shop: true, weaponType: 'sword' as const, material: 'steel' as const, grade: 'common' as const, stat: 'str' as const, power: 8 },
  { id: 'shirt', name: 'Iron Shirt', slot: 'armor' as const, text: '.', price: 20, shop: true, guard: 3 },
  { id: 'luck_charm', name: 'Luck Charm', slot: 'accessory' as const, text: '.', price: 20, shop: true, bonus: { stat: 'luk' as const, amount: 5 } },
  { id: 'captains_pin', name: 'Captain’s Pin', slot: 'accessory' as const, text: '.', price: 20, shop: true, bonus: { stat: 'cha' as const, amount: 5 } },
  { id: 'draught', name: 'Healing Draught', slot: 'consumable' as const, text: '.', price: 25, shop: true, use: { health: 30 } },
  { id: 'ranked_blade', name: 'Ranked Blade', slot: 'weapon' as const, text: '.', price: 20, shop: true, minRank: 'C' as const, weaponType: 'sword' as const, material: 'iron' as const, grade: 'common' as const, stat: 'str' as const, power: 4 },
]
const content = makeContent({ items })

describe('gear calculations', () => {
  it('adds weapon power and accessory stats, clamps bonuses, and reduces damage', () => {
    const life = makeLife({
      stats: { str: 37, luk: 98, kar: 20 },
      inventory: [{ uid: 'i1', itemId: 'iron_sword', years: 0 }, { uid: 'i2', itemId: 'luck_charm', years: 0 }, { uid: 'i3', itemId: 'shirt', years: 0 }],
      equipped: { weapon: 'i1', accessory: 'i2', armor: 'i3' },
    })

    expect(weaponPower(life, content)).toBe(7)
    expect(effectiveStat(life, 'luk', content)).toBe(100)
    expect(effectiveStat(life, 'kar', content)).toBe(20)
    expect(armorGuard(life, content)).toBe(3)
    expect(reduceLoss(15, life, content)).toBe(12)
    expect(reduceLoss(2, life, content)).toBe(1)
    expect(combatPower(life, content)).toBeGreaterThan(combatPower(makeLife({ stats: { str: 37 } }), content))
  })

  it('uses accessory bonuses for checks without changing karma', () => {
    const fixed = { d100: () => 35 } as Rng
    const plain = makeLife({ stats: { cha: 10, kar: 20 } })
    const charm = makeLife({
      stats: { cha: 10, kar: 20 },
      inventory: [{ uid: 'i1', itemId: 'captains_pin', years: 0 }],
      equipped: { accessory: 'i1' },
    })
    const check = { stat: 'cha' as const, dc: 0 }
    expect(rollCheck(plain, check, fixed, content).success).toBe(false)
    expect(rollCheck(charm, check, fixed, content).success).toBe(true)
    expect(effectiveStat(charm, 'kar', content)).toBe(20)
  })

  it('caps inventory at 20 and supports the zero-AP shop actions', () => {
    let life = makeLife({ age: 20, gold: 100, inventory: Array.from({ length: 20 }, (_, i) => ({ uid: `i${i + 1}`, itemId: 'iron_sword', years: 0 })) })
    expect(addItem(life, 'draught')).toMatchObject({ added: false })
    life = makeLife({ age: 20, gold: 100 })
    const state = makeState({ life })
    const bought = performAction(state, content, { type: 'buy', item: 'iron_sword' }).state
    expect(bought.life.inventory[0]).toMatchObject({ uid: 'i1', itemId: 'iron_sword' })
    const equipped = performAction(bought, content, { type: 'equip', uid: 'i1' }).state
    const sold = performAction(equipped, content, { type: 'sell', uid: 'i1' }).state
    expect(sold.life.equipped.weapon).toBeUndefined()
    expect(sold.life.gold).toBe(87)
    expect(Object.values(AP_COST).slice(-5)).toEqual([0, 0, 0, 0, 0])
    expect(availableActions(state, content).find((o) => o.action.type === 'buy')?.enabled).toBe(true)
    const zeroPoint = makeState({
      life: makeLife({
        age: 20, actionPoints: 0, gold: 100,
        inventory: [{ uid: 'i1', itemId: 'iron_sword', years: 0 }, { uid: 'i2', itemId: 'draught', years: 0 }, { uid: 'i3', itemId: 'steel_blade', years: 0 }],
        equipped: { weapon: 'i1' },
      }),
    })
    for (const type of ['buy', 'sell', 'equip', 'unequip', 'use_item']) {
      expect(availableActions(zeroPoint, content).some((option) => option.action.type === type && option.enabled)).toBe(true)
    }
  })

  it('uses a healing item during a dive and keeps ordinary shop actions out of the dive', () => {
    const state = makeState({ life: makeLife({ age: 20, health: 50, inventory: [{ uid: 'i1', itemId: 'draught', years: 0 }], dive: { dungeonId: 'test_cave', floor: 2, loot: 0, xp: 0, items: [] } }) })
    expect(availableActions(state, content).map((o) => o.action.type)).toContain('use_item')
    expect(availableActions(state, content).map((o) => o.action.type)).not.toContain('buy')
    const used = performAction(state, content, { type: 'use_item', uid: 'i1' }).state
    expect(used.life.health).toBe(80)
    expect(used.life.inventory).toEqual([])
  })

  it('enforces shop age, rank, price, capacity, and soul-forged selling rules', () => {
    const young = makeState({ life: makeLife({ age: 5, gold: 100 }) })
    expect(availableActions(young, content).find((option) => option.action.type === 'buy' && option.action.item === 'iron_sword'))
      .toMatchObject({ enabled: false, reason: expect.stringMatching(/^Too young · from age \d+$/) })
    expect(shopStock(makeLife({ guild: { guildId: 'adventurers', rank: 'F', reputation: 0 } }), content).some((item) => item.id === 'ranked_blade')).toBe(false)
    expect(shopStock(makeLife({ guild: { guildId: 'adventurers', rank: 'C', reputation: 0 } }), content).some((item) => item.id === 'ranked_blade')).toBe(true)
    const poor = makeState({ life: makeLife({ age: 20, gold: 19 }) })
    expect(availableActions(poor, content).find((option) => option.action.type === 'buy' && option.action.item === 'iron_sword'))
      .toMatchObject({ enabled: false, reason: 'Not enough gold' })
    const full = makeState({ life: makeLife({ age: 20, gold: 100, inventory: Array.from({ length: 20 }, (_, i) => ({ uid: `i${i}`, itemId: 'iron_sword', years: 0 })) }) })
    expect(availableActions(full, content).find((option) => option.action.type === 'buy' && option.action.item === 'iron_sword'))
      .toMatchObject({ enabled: false, reason: 'Your bags are full' })
    const soul = makeState({ life: makeLife({ age: 20, inventory: [{ uid: 'i1', itemId: 'iron_sword', years: 10, soulName: 'Northwind' }] }) })
    expect(availableActions(soul, content).find((option) => option.action.type === 'sell'))
      .toMatchObject({ enabled: false, reason: 'It would not forgive you' })
  })
})
