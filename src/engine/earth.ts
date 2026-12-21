import type { Life } from './types'

export function inheritedEarthStrength(generation: number): 0 | 0.25 | 0.5 | 1 {
  if (generation >= 4) return 0
  if (generation === 3) return 0.25
  if (generation === 2) return 0.5
  return 1
}

export function earthMythEligible(life: Life): boolean {
  return life.earth.strength === 0
}

export function introduceIdea(life: Life, id: string): Life {
  if (life.earth.introduced.includes(id)) return life
  return {
    ...life,
    earth: { ...life.earth, introduced: [...life.earth.introduced, id] },
    flags: { ...life.flags, [`introduced_${id}`]: true },
  }
}
