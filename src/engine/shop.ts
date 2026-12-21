import { rankIndex } from './guild'
import { createRng } from './rng'
import type { Content, Item, Life } from './types'

const STOCK_SIZE = 5

export function eligibleStock(life: Life, content: Content, preview = false): Item[] {
  const rank = life.guild ? rankIndex(life.shopRank ?? life.guild.rank) : preview ? rankIndex('F') : -1
  return content.items.filter(item => item.shop && (!item.minRank || rank >= rankIndex(item.minRank)))
}

// Each equipment shop has an independent stream. Browsing never advances gameplay RNG.
function selectYear(pool: Item[], life: Life, slot: string): Item[] {
  if (pool.length <= STOCK_SIZE) return pool
  let seed = 0
  for (const char of life.id + '/' + slot) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0
  // Rotate one guaranteed item and omit last year's featured item, so even small pools change.
  const offset = createRng(seed).int(0, pool.length - 1)
  const featured = (offset + life.age) % pool.length
  const previous = (featured + pool.length - 1) % pool.length
  const rest = pool.filter((_, i) => i !== featured && i !== previous)
  const rng = createRng(seed + Math.imul(life.age, 0x9e3779b1))
  const result = [pool[featured]]
  while (result.length < STOCK_SIZE) result.push(rest.splice(rng.int(0, rest.length - 1), 1)[0])
  return result
}

export function shopStock(life: Life, content: Content, preview = false): Item[] {
  const pools = { weapon: [] as Item[], armor: [] as Item[], accessory: [] as Item[] }
  const supplies: Item[] = []
  for (const item of eligibleStock(life, content, preview)) {
    if (item.slot === 'weapon' || item.slot === 'armor' || item.slot === 'accessory') pools[item.slot].push(item)
    else supplies.push(item)
  }
  return [...Object.entries(pools).flatMap(([slot, items]) => selectYear(items, life, slot)), ...supplies]
}
