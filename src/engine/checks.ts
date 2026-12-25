import type { Rng } from './rng'
import type { Check, Life } from './types'
import { effectiveStat } from './gear'
import type { Content } from './types'
import { checkBonus, hasSkill } from './skills'

export function rollCheck(
  life: Life,
  check: Check,
  rng: Rng,
  content?: Content,
): { success: boolean; roll: number; natural: number; fateUsed?: true } {
  const stat = content ? effectiveStat(life, check.stat, content) : life.stats[check.stat]
  const luck = content ? effectiveStat(life, 'luk', content) : life.stats.luk
  const bonus = (check.bonus ?? 0) + (content ? checkBonus(life, check.stat, content) : 0)
  const result = (natural: number) => {
    const roll = natural + stat + Math.floor(luck / 10) + bonus
    let success = roll >= check.dc + 50
    if (natural >= 96) success = true
    else if (natural <= 5) success = false
    return { success, roll, natural }
  }
  const first = result(rng.d100())
  if (
    check.stat === 'luk' && !first.success && hasSkill(life, 'fates_favor') &&
    !life.flags.fates_favor_used
  ) {
    const second = result(rng.d100())
    return { ...second, fateUsed: true }
  }
  return first
}
