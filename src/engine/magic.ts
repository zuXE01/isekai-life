import type { Life, Race } from './types'
import type { Rng } from './rng'
import { tree } from '../content/vocations'

export const AWAKEN_BASE: Record<string, number> = {
  human: 0.07,
  elf: 0.12,
  dwarf: 0.035,
  wolfkin: 0.045,
  catkin: 0.07,
  slime: 0.12,
  goblin: 0.035,
}

export function awakenChance(race: Race, mag: number): number {
  return Math.min(0.25, (AWAKEN_BASE[race.id] ?? 0.08) * (1 + mag / 50))
}

export function rollAwakening(life: Life, race: Race, rng: Rng): { life: Life; awakened: boolean } {
  if (life.magic.awakened || life.age < 5 || life.age > 15) return { life, awakened: false }
  // The crystal has looked: a class without magic ends the childhood stirrings. Later chances remain.
  if (life.vocation && !tree[life.vocation.line[0]]?.caster) return { life, awakened: false }
  const chance = awakenChance(race, life.stats.mag) + (life.theory ?? 0) * 0.01
  const rolls = life.magic.awakenRolls + 1
  if (!rng.chance(chance)) return { life: { ...life, magic: { ...life.magic, awakenRolls: rolls } }, awakened: false }
  return { life: { ...life, magic: { ...life.magic, awakenRolls: rolls } }, awakened: true }
}
