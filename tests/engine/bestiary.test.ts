import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { encounter } from '../../src/content/bestiary'
import { performAction } from '../../src/engine/actions'
import { newGame } from '../../src/engine/life'

const content = loadContent()

it('exposes every species on playable floors and keeps boss floors separate', () => {
  const seen = new Set<string>()
  for (const d of content.dungeons.filter((dungeon) => dungeon.id !== 'endless_stair')) {
    for (let floor = 1; floor <= d.floors; floor++) {
      for (let age = 15; age <= 70; age++) {
        const foe = encounter(content.regions, d, floor, age)
        if (d.bosses[floor]) expect(foe).toBeUndefined()
        else seen.add(foe!.id)
      }
    }
  }
  expect(seen.size).toBe(180)
  expect(content.regions.flatMap(r => r.common)).toHaveLength(150)
  expect(content.regions.flatMap(r => r.mythical)).toHaveLength(30)
  expect(content.bosses).toHaveLength(61)
  expect(content.races.filter(r => r.family === 'monstrous').map(r => r.id)).toEqual(['slime', 'goblin'])
  expect(content.evolutions).toHaveLength(14)
})

it('restricts hunts by kingdom and rewards each world boss once', () => {
  const bosses = content.regions.flatMap(r => r.giants)
  expect(new Set(bosses.map(b => b.id)).size).toBe(15)
  for (const b of bosses) {
    const game = newGame(42, content)
    game.pending = []
    Object.assign(game.life, { age: 30, actionPoints:10, raceLevels: 300, kingdom: b.kingdom })
    const hunt = { type: 'hunt', target: b.id } as const
    const { state } = performAction(game, content, hunt)
    expect(state.life.gold).toBeGreaterThan(game.life.gold)
    expect(() => performAction(state, content, hunt)).toThrow('Already slain')
    game.life.kingdom = b.kingdom === 'verdane' ? 'ashmoor' : 'verdane'
    expect(() => performAction(game, content, hunt)).toThrow('Unknown action')
  }
})
