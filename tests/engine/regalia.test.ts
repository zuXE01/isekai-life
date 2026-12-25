import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { regalia } from '../../src/content/regalia'
import { armorGuard, effectiveStat } from '../../src/engine/gear'
import { eligibleStock } from '../../src/engine/shop'
import { WeaponRankSchema } from '../../src/schemas/content'
import { makeLife } from '../helpers/fixtures'

const content = loadContent()

it('has 25 distinct builds per regular tier and 10 world items per slot', () => {
  for (const slot of ['armor','accessory']) {
    const items = content.items.filter(item => item.slot === slot && item.gearRank)
    expect(items).toHaveLength(260)
    for (const rank of WeaponRankSchema.options) {
      const tier = items.filter(item => item.gearRank === rank)
      expect(tier).toHaveLength(rank === 'World' ? 10 : 25)
      expect(new Set(tier.map(item => JSON.stringify([item.guard,item.bonus,item.secondary]))).size).toBe(tier.length)
    }
  }
})

it('ships a separate 16px icon for each new item', () => {
  const icons = regalia.map(item => {
    const png = readFileSync('public/art/icons/equipment/' + item.id + '.png')
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([16,16])
    return png.toString('base64')
  })
  expect(new Set(icons).size).toBe(520)
})

it('keeps world gear out of the shop and stacks guard, primary and secondary bonuses', () => {
  const stock = eligibleStock(makeLife({
    guild: { guildId:'lantern_guild', rank:'S+', reputation:100 },
  }), content)
  expect(stock.filter(item => item.gearRank === 'SSS+')).toHaveLength(50)
  expect(stock.filter(item => item.gearRank === 'World')).toEqual([])
  const items = regalia.filter(item => item.gearRank === 'World')
  expect(items).toHaveLength(20)
  const life = makeLife({
    stats: {str:10,mag:10},
    equipped: {armor:'i1', accessory:'i2'},
    inventory: [items[0],items[10]].map((item,i)=>({uid:'i'+(i+1),itemId:item.id,years:0})),
  })
  expect(armorGuard(life,content)).toBe(12)
  expect(effectiveStat(life,'str',content)).toBe(34)
  expect(effectiveStat(life,'mag',content)).toBe(22)
})
