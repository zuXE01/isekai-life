import { expect, it } from 'vitest'
import { combatPower, resolveCardFight } from '../../src/engine/combat'
import { choiceBlockReason, meetsRequires } from '../../src/engine/conditions'
import { partyBonus } from '../../src/engine/people'
import { resolveChoice } from '../../src/engine/resolve'
import type { Rng } from '../../src/engine/rng'
import type { GameEvent, Item, Life } from '../../src/engine/types'
import { makeContent, makeLife, makePerson, makeState } from '../helpers/fixtures'

const relic: Item = { id: 'relic', name: 'The Relic', slot: 'accessory', text: 'Old.', price: 1, shop: false, bonus: { stat: 'luk', amount: 1 } }
const card = (power: number): GameEvent => ({
  id: 'brawl', title: 'Brawl', text: 'x', ageRange: [0, 200], weight: 0, chainOnly: true,
  choices: [{
    label: 'Fight', fight: { power }, requires: { inventorySpace: true },
    success: { effects: { gainItem: 'relic' }, log: 'You won.' }, failure: { effects: { happiness: -5 }, log: 'You lost.' },
  }],
})
const contentWith = (power: number) => makeContent({ events: [card(power)], items: [relic] })
const start = (life: Partial<Life> = {}) => makeState({ life: { ...makeLife({ age: 20 }), ...life }, pending: ['brawl'] })
const stub = (roll: number) => ({ d100: () => roll }) as Rng
const full = Array.from({ length: 20 }, (_, i) => ({ uid: `i${i}`, itemId: 'relic', years: 0 }))

it('wins against a power far below yours and gives the item', () => {
  const { state, logs } = resolveChoice(start(), contentWith(-100), 0)
  expect(state.life.inventory.map((i) => i.itemId)).toEqual(['relic'])
  expect(logs).toEqual(['You won.', 'You received The Relic.'])
})

it('kills you, as a duel, against a power far above yours', () => {
  const { state } = resolveChoice(start(), contentWith(890), 0)
  expect(state.life).toMatchObject({ alive: false, deathCause: 'duel', health: 0, happiness: 45 })
  expect(state.life.inventory).toEqual([])
})

it('scores a fight like a boss, counting your party', () => {
  const content = contentWith(0)
  const life = makeLife({ age: 20, people: [makePerson({ inParty: true, power: 40 })] })
  const even = combatPower(life, content, 'duel') + partyBonus(life)
  expect(partyBonus(life)).toBe(10)
  expect(resolveCardFight(life, content, even, stub(50))).toBe('win')
  expect(resolveCardFight(life, content, even, stub(49))).toBe('driven')
  expect(resolveCardFight(life, content, even, stub(20))).toBe('driven')
  expect(resolveCardFight(life, content, even, stub(19))).toBe('deadly')
})

it('leaves you at no more than 10 health on a narrow loss', () => {
  // Every seed either wins, narrowly loses or dies; each narrow loss must obey the cap.
  const content = contentWith(combatPower(makeLife({ age: 20 }), contentWith(0), 'duel'))
  const ends = Array.from({ length: 60 }, (_, i) => resolveChoice({ ...start(), rngState: i * 7919 + 1 }, content, 0).state.life)
  const narrow = ends.filter((life) => life.alive && life.inventory.length === 0)
  expect(narrow.length).toBeGreaterThan(5)
  expect(narrow.every((life) => life.health === 10)).toBe(true)
  const weak = { ...start({ health: 4 }), rngState: 1 }
  for (let i = 0; i < 60; i++) {
    const life = resolveChoice({ ...weak, rngState: i * 7919 + 1 }, content, 0).state.life
    if (life.alive && life.inventory.length === 0) expect(life.health).toBe(4)
  }
})

it('locks the choice when the bags are full', () => {
  const content = contentWith(0)
  const life = makeLife({ inventory: full })
  expect(choiceBlockReason(life, card(0).choices[0]!, content)).toBe('Needs a free bag slot')
  expect(choiceBlockReason({ ...life, inventory: full.slice(1) }, card(0).choices[0]!, content)).toBeNull()
  expect(meetsRequires(life, { inventorySpace: true }, content)).toBe(false)
  expect(meetsRequires({ ...life, inventory: full.slice(1) }, { inventorySpace: true }, content)).toBe(true)
})

it('says you lived after a narrow loss, and not after a win', () => {
  const content = contentWith(combatPower(makeLife({ age: 20 }), contentWith(0), 'duel'))
  for (let i = 0; i < 60; i++) {
    const { state, logs } = resolveChoice({ ...start(), rngState: i * 7919 + 1 }, content, 0)
    const narrow = state.life.alive && state.life.inventory.length === 0
    expect(logs.includes('You got away, barely.')).toBe(narrow)
  }
})

it.each([
  ['the goddess', { flags: { goddess_fight: true } }, { goddess_fight: false }, 'The goddess turned the deadly blow aside.', 80],
  ['Second Wind', { skills: [{ skillId: 'second_wind', tier: 'unique' as const }] }, { second_wind_used: true }, 'Second Wind pulled you back from death.', 10],
  ['Sacred Resurrection', { skills: [{ skillId: 'lesson_luciel', tier: 'unique' as const }] }, { resurrection_spent: true }, 'Sacred Resurrection brings you back. The mark on your hand fades.', 12],
])('lets %s save you once from a deadly fight', (_, life, flags, line, health) => {
  const content = contentWith(890)
  const first = resolveChoice(start(life), content, 0)
  expect(first.state.life).toMatchObject({ alive: true, health, flags })
  expect(first.state.life.deathCause).toBeUndefined()
  expect(first.state.life.inventory).toEqual([])
  expect(first.logs).toContain(line)
  const second = resolveChoice({ ...first.state, pending: ['brawl'] }, content, 0)
  expect(second.state.life.alive).toBe(false)
})
