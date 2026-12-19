import type { Rng } from './rng'
import type { Check, Life } from './types'

export function rollCheck(
  life: Life,
  check: Check,
  rng: Rng,
): { success: boolean; roll: number; natural: number } {
  const natural = rng.d100()
  const roll = natural + life.stats[check.stat] + Math.floor(life.stats.luk / 10) + (check.bonus ?? 0)
  let success = roll >= check.dc + 50
  if (natural >= 96) success = true
  else if (natural <= 5) success = false
  return { success, roll, natural }
}
