import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { eligibleStock, shopStock } from '../../src/engine/shop'
import { newGame } from '../../src/engine/life'
import { serialize, deserialize } from '../../src/platform/save'
import { RankSchema } from '../../src/schemas/content'
import { advanceYear } from '../../src/engine/year'

const content = loadContent()
const slots = ['weapon','armor','accessory']

it('offers five unique eligible items per shop each year at every rank', () => {
  for (const rank of RankSchema.options) {
    const life = newGame(12,content).life
    life.guild = { guildId:'lantern_guild', rank, reputation: 0 }
    const eligible = new Set(eligibleStock(life, content))
    const previous = new Map<string, string>()
    for (let age=15; age<55; age++) {
      const stock = shopStock({ ...life, age }, content)
      expect(stock.every(item => eligible.has(item))).toBe(true)
      for (const slot of slots) {
        const ids = stock.filter(i => i.slot === slot).map(i => i.id)
        expect(ids).toHaveLength(5)
        expect(new Set(ids).size).toBe(5)
        const list = ids.sort().join(',')
        expect(list).not.toEqual(previous.get(slot))
        previous.set(slot,list)
      }
    }
  }
})

it('keeps the same offers after purchase and reload, and refuses off-shelf purchases', () => {
  const state = newGame(42, content)
  state.pending = []
  Object.assign(state.life, { age:20, gold:50000, kingdom:'verdane', guild:{ guildId:'lantern_guild', rank:'S+', reputation:100 } })
  const offers = shopStock(state.life,content)
  const purchases = availableActions(state,content).filter(o => o.action.type === 'buy')
  expect(purchases.map(o=>o.action)).toEqual(offers.map(item => ({type:'buy', item:item.id})))
  const hidden = eligibleStock(state.life,content).find(i => !offers.includes(i))!
  expect(() => performAction(state,content,{type:'buy',item:hidden.id})).toThrow()
  const bought = performAction(state,content,purchases[0].action).state
  const loaded = deserialize(serialize(bought))!
  expect(shopStock(loaded.life,content)).toEqual(offers)
  expect(shopStock(advanceYear(loaded,content).life,content)).not.toEqual(offers)
})
