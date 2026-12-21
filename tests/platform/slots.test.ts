import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { rollOrigin, rerollOffers, beginLife } from '../../src/engine/origin'
import { createSlots } from '../../src/platform/slots'

const content = loadContent()
it('keeps the seeded first gift, permits one distinct reroll and rejects forged choices', () => {
  const o = rollOrigin(41, content)
  expect(beginLife(o, o.offers[0], content)).toEqual(newGame(41, content))
  const other = rerollOffers(o, content)
  expect(new Set([...o.offers, ...other.offers]).size).toBe(6)
  expect(() => rerollOffers(other, content)).toThrow()
  expect(() => beginLife(other, o.offers[0], content)).toThrow()
})
it('imports once, preserves the original and shares endings across deletion and reload', () => {
  const map = new Map<string,string>()
  const storage = { getItem: (k:string) => map.get(k) ?? null, setItem: (k:string,v:string) => { map.set(k,v) }, removeItem: (k:string) => { map.delete(k) } }
  const game = newGame(10,content)
  game.meta.endingsUnlocked.push('legacy')
  const raw = JSON.stringify(game)
  map.set('isekai-life/save', raw)
  const slots = createSlots(storage)
  expect(slots.read(1)).toEqual(JSON.parse(raw))
  slots.remove(1)
  const origin = rerollOffers(rollOrigin(2,content),content)
  slots.write(2,{kind:'origin',origin,step:'goddess'})
  const again = createSlots(storage)
  expect(again.read(1)).toBeNull()
  expect(again.read(2)).toEqual(JSON.parse(JSON.stringify({kind:'origin',origin,step:'goddess'})))
  expect(again.meta().endingsUnlocked).toContain('legacy')
  expect(map.get('isekai-life/save')).toBe(raw)
})

it('keeps an unreadable legacy save in backup without blocking other slots', () => {
  const map = new Map([['isekai-life/save','{"version":500}']])
  const slots = createSlots({ getItem: k=>map.get(k)??null, setItem: (k,v)=>{map.set(k,v)}, removeItem:k=>{map.delete(k)} })
  expect(slots.read(1)).toBeNull()
  expect(map.get('isekai-life/slot/1/backup')).toBe('{"version":500}')
  expect(map.get('isekai-life/save')).toBe('{"version":500}')
})
