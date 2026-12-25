import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { stair } from '../../src/content/stair'
import { combatPower, resolveFloor } from '../../src/engine/combat'
import { createRng } from '../../src/engine/rng'
import { makeLife } from '../helpers/fixtures'

it('lets a strong life climb from floor 90 to the Void about half the time', () => {
  const content = loadContent()
  const plain = makeLife({ age: 30, raceLevels: 0 })
  const life = { ...plain, raceLevels: 210 - combatPower(plain, content, 'expedition') }
  expect(combatPower(life, content, 'expedition')).toBe(210)
  let reached = 0
  for (let seed = 1; seed <= 4000; seed++) {
    const rng = createRng(seed * 7919)
    let health = 100
    for (let floor = 91; health > 0; floor++) {
      const result = resolveFloor(life, content, stair, floor, rng)
      if (result.kind !== 'clear') break
      health -= result.healthLoss
      if (floor === 100) { reached++; break }
    }
  }
  expect(reached / 4000).toBeGreaterThan(0.4)
  expect(reached / 4000).toBeLessThan(0.6)
})
