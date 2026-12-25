import { hasSkill, shake } from './skills'
import type { Life } from './types'

/** Spend the first protection that turns aside a deadly blow, or undefined when there is none. */
export function rescue(life: Life): { life: Life; log: string } | undefined {
  if (life.flags.goddess_fight) {
    return {
      life: { ...life, health: Math.max(1, life.health), flags: { ...life.flags, goddess_fight: false } },
      log: 'The goddess turned the deadly blow aside.',
    }
  }
  return revive(life)
}

/** The gifts that answer any death from lost health, fight or not. */
export function revive(life: Life): { life: Life; log: string } | undefined {
  if (hasSkill(life, 'second_wind') && !life.flags.second_wind_used) {
    return {
      life: shake({ ...life, health: 10, flags: { ...life.flags, second_wind_used: true } }),
      log: 'Second Wind pulled you back from death.',
    }
  }
  if (hasSkill(life, 'lesson_luciel') && !life.flags.resurrection_spent) {
    return {
      life: { ...life, health: 12, flags: { ...life.flags, resurrection_spent: true } },
      log: 'Sacred Resurrection brings you back. The mark on your hand fades.',
    }
  }
  return undefined
}
