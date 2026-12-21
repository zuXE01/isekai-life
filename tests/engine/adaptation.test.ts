import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { performAction, type Action } from '../../src/engine/actions'
import { advanceGrowth, describeGrowth, growthBonus, observeAction, observeTechnique } from '../../src/engine/adaptation'
import { combatPower } from '../../src/engine/combat'
import { newGame } from '../../src/engine/life'
import type { Life } from '../../src/engine/types'
import { advanceYear } from '../../src/engine/year'
import { deserialize, serialize } from '../../src/platform/save'
import { LifeSchema } from '../../src/schemas/state'

const content = loadContent()
function setup() {
  const game = newGame(42, content)
  game.pending = []
  const l = game.life
  l.age = 20
  l.actionPoints = 3
  l.mana = l.manaMax = 30
  l.magic = { awakened: true, knownSchools: ['flame', 'tempest_school'], awakenRolls: 0 }
  l.mastery = { flame: { rank: 1, progress: 0 }, tempest_school: { rank: 1, progress: 0 } }
  l.techniques = ['flame_ember_spark', 'tempest_gale_rush']
  l.inventory = [{ uid: 'a', itemId: 'iron_short_sword', years: 0 }]
  l.equipped = { weapon: 'a' }
  return game
}
function practice(life: Life, action: Action, count: number) {
  for (let i = 0; i < count; i++) life = observeAction(life, content, action)
  return life
}
const cast = { type: 'drill', school: 'flame' } as const
const duel = { type: 'duel', duelist: 'brisk_tamsin' } as const

it('spends AP and mana, respects old saves, and logs an automatic breakthrough after reloading', () => {
  const game = setup()
  expect(deserialize(serialize(game))!.life.growth).toBeUndefined()
  game.life = practice(game.life, cast, 3)
  const next = performAction(game, content, cast).state
  expect(next.life.actionPoints).toBe(2)
  expect(next.life.mana).toBeLessThan(30)
  expect(game.life.growth?.magic?.field).toBe(3)
  const saved = deserialize(serialize(next))!
  const aged = advanceYear(saved, content)
  expect(aged.life.growth?.magic?.stage).toBe(1)
  expect(aged.life.log.some(l => l.text.includes('Spell Surge I'))).toBe(true)
  expect(aged.life.growth).toEqual(advanceYear(next, content).life.growth)
  game.life.mana = 0
  expect(() => performAction(game, content, cast)).toThrow('Not enough mana')
})

it('replaces a branch when behavior changes and enforces the shared cooldown', () => {
  const trained = practice(setup().life, { type: 'level_job' }, 4)
  const first = advanceGrowth(trained, content).life
  expect(growthBonus(first, content, 'cha')).toBe(1)
  const changed = practice(first, { type: 'quest', slot: 0 }, 50)
  expect(advanceGrowth({ ...changed, age: 21 }, content).logs).toEqual([])
  const second = advanceGrowth({ ...changed, age: 22 }, content).life
  expect(growthBonus(second, content, 'cha')).toBe(0)
  expect(growthBonus(second, content, 'luk')).toBe(2)
  expect(second.growth?.skill?.field).toBe(6)
  expect(advanceGrowth({ ...second, age: 80 }, content).logs).toEqual([])
})

it('gates styles by weapon and encounter, ignores free actions and limits stacked bonuses', () => {
  const base = setup().life
  expect(practice(base, { type: 'dive_deeper' }, 100)).toBe(base)
  expect(practice({ ...base, equipped: {} }, duel, 10).growth).toBeUndefined()
  let l = practice(base, duel, 100)
  for (const age of [20, 22]) l = advanceGrowth({ ...l, age }, content).life
  expect(combatPower(l, content, 'duel') - combatPower(base, content)).toBe(2)
  expect(combatPower(l, content, 'expedition')).toBe(combatPower(base, content))
  expect(growthBonus({ ...l, equipped: {} }, content, 'duel')).toBe(0)
  l = practice(l, cast, 100)
  l = practice(l, { type: 'drill', school: 'tempest_school' }, 100)
  for (const age of [24, 26, 28, 30]) {
    const result = advanceGrowth({ ...l, age }, content)
    expect(result.logs).toHaveLength(1)
    l = result.life
  }
  expect(combatPower(l, content, 'duel') - combatPower(base, content)).toBe(4)
  expect(l.growth?.martial?.stage).toBe(2)
  expect(LifeSchema.safeParse({ ...l, growth: { sword: { ...l.growth?.sword, stage: 99 } } }).success).toBe(false)
})

it('counts known story techniques once and keeps an academic specialization distinct', () => {
  const l = observeTechnique(setup().life, content, ['flame_ember_spark', 'tempest_gale_rush'])
  expect(l.growth?.magic?.field).toBe(1)
  expect(l.growth?.martial).toBeUndefined()
  const trained = practice(l, { type: 'study', school: 'flame' }, 3)
  const next = advanceGrowth(trained, content).life
  expect(describeGrowth(next, content, 'magic')?.title).toContain('Clear Mind')
  expect(growthBonus(next, content, 'mag')).toBe(1)
  expect(growthBonus(next, content, 'battle')).toBe(0)
})
