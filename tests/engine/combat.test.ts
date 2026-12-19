import { describe, expect, it } from 'vitest'
import {
  bestMartialSchool, combatPower, floorDanger, resolveDuel, resolveFloor, styleEdge, threatRank,
} from '../../src/engine/combat'
import { characterLevel } from '../../src/engine/effects'
import type { Rng } from '../../src/engine/rng'
import { createRng } from '../../src/engine/rng'
import { MARTIAL_TITLES, makeContent, makeLife } from '../helpers/fixtures'

/** An Rng whose d100 returns the given rolls in order and whose int returns its minimum. */
function stubRng(rolls: number[]): Rng {
  let i = 0
  return {
    next: () => 0,
    int: (min) => min,
    d100: () => rolls[i++ % rolls.length],
    chance: () => false,
    pickWeighted: (items) => items[0]?.item,
    state: () => 0,
  }
}

const content = makeContent()
const trio = makeContent({
  schools: [
    { id: 'tempest', name: 'Tempest School', kind: 'martial', stat: 'str', maxRank: 5, titles: MARTIAL_TITLES, beats: 'serpent', text: '' },
    { id: 'still_water', name: 'Still Water School', kind: 'martial', stat: 'cha', maxRank: 5, titles: MARTIAL_TITLES, beats: 'tempest', text: '' },
    { id: 'serpent', name: 'Serpent School', kind: 'martial', stat: 'luk', maxRank: 5, titles: MARTIAL_TITLES, beats: 'still_water', text: '' },
  ],
})
const cave = content.dungeons[0]

describe('combat power', () => {
  it('adds level, primary stat and 5 per martial rank', () => {
    const life = makeLife({
      jobs: [{ jobId: 'swordsman', level: 1 }], focusJob: 'swordsman',
      stats: { str: 30 }, mastery: { tempest: { rank: 2, progress: 0 } },
    })
    expect(combatPower(life, content)).toBe(characterLevel(life) + 30 + 10)
  })
  it('adds 5 per best spell circle', () => {
    const life = makeLife({
      jobs: [{ jobId: 'mage', level: 10 }], focusJob: 'mage',
      stats: { mag: 40 }, mastery: { flame: { rank: 4, progress: 0 } },
    })
    expect(combatPower(life, content)).toBe(10 + 40 + 5 * 3)
  })
  it('uses the higher of str and mag without a job', () => {
    expect(combatPower(makeLife({ stats: { str: 12, mag: 33 } }), content)).toBe(33)
  })
})

describe('threat ranks', () => {
  it('maps danger to a rank', () => {
    expect([0, 19, 20, 129, 130, 219, 220].map(threatRank)).toEqual(['F', 'F', 'E', 'A', 'S', 'Calamity', 'Cataclysm'])
  })
  it('makes boss floors 1.5× as dangerous', () => {
    expect(floorDanger(cave, 4)).toBe(40)
    expect(floorDanger(cave, 5)).toBe(75)
  })
})

describe('martial matchup', () => {
  it('follows Tempest > Serpent > Still Water > Tempest', () => {
    expect(styleEdge('tempest', 'serpent', trio)).toBe(10)
    expect(styleEdge('serpent', 'tempest', trio)).toBe(-10)
    expect(styleEdge('still_water', 'tempest', trio)).toBe(10)
    expect(styleEdge('serpent', 'still_water', trio)).toBe(10)
    expect(styleEdge(undefined, 'tempest', trio)).toBe(0)
    expect(styleEdge('tempest', 'tempest', trio)).toBe(0)
  })
  it('picks the highest martial rank as your school', () => {
    const life = makeLife({ mastery: { serpent: { rank: 1, progress: 0 }, still_water: { rank: 3, progress: 0 } } })
    expect(bestMartialSchool(life, trio)).toBe('still_water')
    expect(bestMartialSchool(makeLife(), trio)).toBeUndefined()
  })
})

describe('floors', () => {
  // power 30 (no job, str 30) on floor 1 of the cave (danger 10): score = roll + 20
  const life = makeLife({ stats: { str: 30, mag: 0 } })
  it('clears cleanly with loot and xp at 80+', () => {
    expect(resolveFloor(life, content, cave, 1, stubRng([60]))).toEqual({ kind: 'clear', gold: 5, xp: 15, healthLoss: 0 })
  })
  it('clears hurt at 40–79', () => {
    expect(resolveFloor(life, content, cave, 1, stubRng([20]))).toEqual({ kind: 'clear', gold: 5, xp: 0, healthLoss: 5 })
  })
  it('forces a retreat at 10–39', () => {
    expect(resolveFloor(life, content, cave, 1, stubRng([10]))).toEqual({ kind: 'retreat', healthLoss: 20 })
  })
  it('is deadly below 10', () => {
    expect(resolveFloor(makeLife({ stats: { str: 0, mag: 0 } }), content, cave, 2, stubRng([5]))).toEqual({ kind: 'deadly' })
  })
  it('is deterministic', () => {
    expect(resolveFloor(life, content, cave, 3, createRng(9))).toEqual(resolveFloor(life, content, cave, 3, createRng(9)))
  })
})

describe('duels', () => {
  const duelist = { ...content.duelists[0], school: 'serpent', power: 30 }
  it('gives a tie to the duelist', () => {
    const life = makeLife({ stats: { str: 30, mag: 0 } })
    expect(resolveDuel(life, trio, duelist, stubRng([50, 50]))).toEqual({ won: false, healthLoss: 10 })
  })
  it('lets the school edge turn a tie into a win', () => {
    const life = makeLife({ stats: { str: 25, mag: 0 }, mastery: { tempest: { rank: 1, progress: 0 } } })
    // power 25 + 5 = 30, +10 Tempest beats Serpent
    expect(resolveDuel(life, trio, duelist, stubRng([50, 50]))).toEqual({ won: true, healthLoss: 0 })
  })
})
