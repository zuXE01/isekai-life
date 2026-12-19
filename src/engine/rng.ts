export interface Rng {
  /** Float in [0, 1). */
  next(): number
  /** Integer in [min, max], inclusive. */
  int(min: number, max: number): number
  /** Integer in 1..100. */
  d100(): number
  chance(p: number): boolean
  pickWeighted<T>(items: { item: T; weight: number }[]): T | undefined
  /** 32-bit internal counter; pass to rngFromState to resume. */
  state(): number
}

/** Mulberry32 PRNG. Its whole state is one 32-bit counter. */
function make(initial: number): Rng {
  let s = initial >>> 0

  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1))

  return {
    next,
    int,
    d100: () => int(1, 100),
    chance: (p) => next() < p,
    pickWeighted<T>(items: { item: T; weight: number }[]): T | undefined {
      let total = 0
      for (const { weight } of items) if (weight > 0) total += weight
      if (total <= 0) return undefined
      let roll = next() * total
      let last: T | undefined
      for (const { item, weight } of items) {
        if (weight <= 0) continue
        last = item
        roll -= weight
        if (roll < 0) return item
      }
      return last
    },
    state: () => s,
  }
}

export function createRng(seed: number): Rng {
  return make(seed)
}

export function rngFromState(state: number): Rng {
  return make(state)
}
