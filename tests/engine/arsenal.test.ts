import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { arsenal } from '../../src/content/arsenal'
import { WeaponRankSchema } from '../../src/schemas/content'
import { eligibleStock } from '../../src/engine/shop'
import { weaponPower } from '../../src/engine/gear'
import { makeLife } from '../helpers/fixtures'

const content = loadContent()

it('has 200 ranked weapons and ten world relics with distinct stat profiles', () => {
  for (const rank of WeaponRankSchema.options) {
    expect(arsenal.filter(item => item.weaponRank === rank)).toHaveLength(rank === 'World' ? 10 : 20)
  }
  expect(new Set(arsenal.map(item => [item.power, item.stat, item.scaling].join('/'))).size).toBe(210)
})

it('supplies a distinct 16px icon for every weapon including legacy gear', () => {
  const weapons = content.items.filter(item => item.slot === 'weapon')
  const images = weapons.map(item => {
    const png = readFileSync('public/art/icons/weapons/' + item.id + '.png')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([16, 16])
    return png.toString('base64')
  })
  expect(new Set(images).size).toBe(weapons.length)
})

it('unlocks all weapons at S+ and applies each scaling percentage in combat', () => {
  const guild = { guildId: 'adventurers', rank: 'S+' as const, reputation: 100 }
  const stock = eligibleStock(makeLife({ guild }), content)
  expect(eligibleStock(makeLife({ guild: { ...guild, rank: 'S' } }), content).some(i => i.weaponRank === 'World')).toBe(false)
  for (const item of arsenal) {
    expect(stock.some(i => i.id === item.id)).toBe(true)
    const life = makeLife({
      stats: { str: 100, luk: 100, mag: 100 },
      inventory: [{ uid: 'i1', itemId: item.id, years: 0 }],
      equipped: { weapon: 'i1' },
    })
    expect(weaponPower(life, content)).toBe(item.power! + item.scaling!)
  }
})
