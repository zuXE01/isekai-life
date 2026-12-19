import { describe, expect, it } from 'vitest'
import { rollCheck } from '../../src/engine/checks'
import type { Rng } from '../../src/engine/rng'
import type { Life } from '../../src/engine/types'

const stubRng = (natural: number): Rng => ({
  next: () => 0,
  int: (min) => min,
  d100: () => natural,
  chance: () => false,
  pickWeighted: () => undefined,
  state: () => 0,
})

const lifeWith = (stat: number, luk = 0): Life =>
  ({ stats: { str: stat, mag: stat, cha: stat, luk, kar: 0 } }) as unknown as Life

describe('rollCheck', () => {
  it('succeeds when roll equals dc + 50', () => {
    const r = rollCheck(lifeWith(50), { stat: 'str', dc: 50 }, stubRng(50))
    expect(r).toEqual({ success: true, roll: 100, natural: 50 })
  })
  it('fails one below the threshold', () => {
    const r = rollCheck(lifeWith(50), { stat: 'str', dc: 50 }, stubRng(49))
    expect(r.success).toBe(false)
    expect(r.roll).toBe(99)
  })
  it('adds floor(luk / 10)', () => {
    const r = rollCheck(lifeWith(50, 35), { stat: 'mag', dc: 50 }, stubRng(47))
    expect(r.roll).toBe(100)
    expect(r.success).toBe(true)
  })
  it('natural 1-5 always fails', () => {
    expect(rollCheck(lifeWith(100), { stat: 'str', dc: 0 }, stubRng(3)).success).toBe(false)
  })
  it('natural 96-100 always succeeds', () => {
    expect(rollCheck(lifeWith(0), { stat: 'str', dc: 100 }, stubRng(98)).success).toBe(true)
  })
  it('adds bonus', () => {
    const r = rollCheck(lifeWith(50), { stat: 'cha', dc: 50, bonus: 10 }, stubRng(40))
    expect(r.roll).toBe(100)
    expect(r.success).toBe(true)
  })
})
