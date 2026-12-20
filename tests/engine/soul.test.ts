import { describe, expect, it } from 'vitest'
import { makeContent, makeLife, makeState } from '../helpers/fixtures'
import { advanceYear } from '../../src/engine/year'
import { soulGrowth } from '../../src/engine/gear'

const blade = { id: 'blade', name: 'Iron Sword', slot: 'weapon' as const, text: '.', price: 20, shop: true, weaponType: 'sword' as const, material: 'iron' as const, grade: 'common' as const, stat: 'str' as const, power: 4 }
const content = makeContent({ items: [blade], names: { ...makeContent().names, soulNames: ['Northwind'] } })

describe('soul-forging', () => {
  it('ages only the equipped weapon and awakens it with a deterministic soul name', () => {
    const life = makeLife({
      age: 9,
      inventory: [{ uid: 'i1', itemId: 'blade', years: 9 }, { uid: 'i2', itemId: 'blade', years: 4 }],
      equipped: { weapon: 'i1' },
    })
    const result = advanceYear(makeState({ life }), content)
    expect(result.life.inventory).toEqual([
      { uid: 'i1', itemId: 'blade', years: 10, soulName: 'Northwind' },
      { uid: 'i2', itemId: 'blade', years: 4 },
    ])
    expect(result.life.log.some((entry) => entry.text === 'Your Iron Sword awakened. You call it Northwind.')).toBe(true)
    expect(result.life.flags.soul_forged).toBe(true)
  })

  it('scales soul growth from the tenth year and supports a 10-year long-lived tap', () => {
    expect(soulGrowth({ uid: 'i1', itemId: 'blade', years: 11, soulName: 'Kindling' })).toBe(0)
    expect(soulGrowth({ uid: 'i1', itemId: 'blade', years: 12, soulName: 'Kindling' })).toBe(1)
    expect(soulGrowth({ uid: 'i1', itemId: 'blade', years: 50, soulName: 'Kindling' })).toBe(15)
    const elfContent = makeContent({
      ...content,
      races: [{ id: 'elf', name: 'Elf', family: 'kin', lifespan: 1000, raceLevels: 0, statMods: {}, weight: 1 }],
    })
    const life = makeLife({
      raceId: 'elf', age: 20, inventory: [{ uid: 'i1', itemId: 'blade', years: 0 }], equipped: { weapon: 'i1' },
    })
    const result = advanceYear(makeState({ life }), elfContent)
    expect(result.life.inventory[0].years).toBe(10)
    expect(result.life.inventory[0].soulName).toBeTruthy()
  })
})
