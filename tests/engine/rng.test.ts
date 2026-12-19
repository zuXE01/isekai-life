import { describe, expect, it } from 'vitest'
import { createRng, rngFromState } from '../../src/engine/rng'

const PIN_NEXT = [0.6270739405881613, 0.002735721180215478, 0.5274470399599522, 0.9810509674716741, 0.9683778982143849]
const PIN_D100 = [61, 45, 86]

describe('rng', () => {
  it('same seed gives the same 20 values', () => {
    const a = createRng(12345)
    const b = createRng(12345)
    const xs = Array.from({ length: 20 }, () => a.next())
    const ys = Array.from({ length: 20 }, () => b.next())
    expect(xs).toEqual(ys)
    for (const x of xs) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })

  it('rngFromState continues the identical sequence', () => {
    const r = createRng(99)
    for (let i = 0; i < 7; i++) r.next()
    const resumed = rngFromState(r.state())
    const expected = Array.from({ length: 10 }, () => r.next())
    const actual = Array.from({ length: 10 }, () => resumed.next())
    expect(actual).toEqual(expected)
  })

  it('d100 stays within 1..100 and hits both ends', () => {
    const r = createRng(7)
    let min = Infinity
    let max = -Infinity
    for (let i = 0; i < 10000; i++) {
      const v = r.d100()
      min = Math.min(min, v)
      max = Math.max(max, v)
    }
    expect(min).toBe(1)
    expect(max).toBe(100)
  })

  it('int is inclusive on both bounds', () => {
    const r = createRng(3)
    const seen = new Set<number>()
    for (let i = 0; i < 500; i++) seen.add(r.int(2, 4))
    expect([...seen].sort()).toEqual([2, 3, 4])
  })

  it('pickWeighted never returns a zero-weight item', () => {
    const r = createRng(5)
    for (let i = 0; i < 500; i++) {
      expect(r.pickWeighted([{ item: 'a', weight: 0 }, { item: 'b', weight: 5 }])).toBe('b')
    }
  })

  it('pickWeighted of an empty list is undefined', () => {
    expect(createRng(1).pickWeighted([])).toBeUndefined()
  })

  it('pins exact output for fixed seeds (save determinism)', () => {
    const a = createRng(1)
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(PIN_NEXT)
    const b = createRng(42)
    expect(Array.from({ length: 3 }, () => b.d100())).toEqual(PIN_D100)
  })
})
