import type { Rng } from './rng'
import type { Check, Life } from './types'
import { effectiveStat } from './gear'
import type { Content } from './types'

export function rollCheck(
  life: Life,
  check: Check,
  rng: Rng,
  content?: Content,
): { success: boolean; roll: number; natural: number } {
  const natural = rng.d100()
  const stat = content ? effectiveStat(life, check.stat, content) : life.stats[check.stat]
  const luck = content ? effectiveStat(life, 'luk', content) : life.stats.luk
  const roll = natural + stat + Math.floor(luck / 10) + (check.bonus ?? 0)
  let success = roll >= check.dc + 50
  if (natural >= 96) success = true
  else if (natural <= 5) success = false
  return { success, roll, natural }
}
