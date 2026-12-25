import { keepers } from '../content/keepers'
import { INVENTORY_MAX } from './gear'
import { createRng } from './rng'
import type { GameState } from './types'

/** The share of lives that are due a Keeper. Few lives end before 40, so nearly all of them get one. */
export const KEEPER_CHANCE = 0.1

/** The Keeper card due now, if any. Fixed by the life's id, so reloading never changes it. */
export function keeperVisit({ life, world }: GameState): string | undefined {
  // Full bags would waste the one meeting, so the Keeper waits.
  if (life.flags.keeper_met || life.inventory.length >= INVENTORY_MAX) return undefined
  let seed = 0
  for (const char of life.id + '/keeper') seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0
  const rng = createRng(seed)
  if (!rng.chance(KEEPER_CHANCE) || life.age < rng.int(16, 40)) return undefined
  const left = keepers.filter(({ itemId }) =>
    !world.flags[`keeper_${itemId}_gone`] && !life.inventory.some((item) => item.itemId === itemId))
  if (left.length === 0) return undefined
  const id = `keeper_${left[rng.int(0, left.length - 1)]!.itemId}`
  return world.flags[`${id}_known`] ? `${id}_again` : id
}
