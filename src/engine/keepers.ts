import { keepers } from '../content/keepers'
import { INVENTORY_MAX } from './gear'
import { createRng, type Rng } from './rng'
import type { GameState } from './types'

/** The share of lives that are due a Keeper. Few lives end before 40, so nearly all of them get one. */
export const KEEPER_CHANCE = 0.1

/** The Keeper card due now, if any. Fixed by the life's id, so reloading never changes it. */
export function keeperVisit({ life, world }: GameState): string | undefined {
  // Full bags would waste the one meeting, so the Keeper waits.
  if (world.flags.tomorrow_came || life.flags.keeper_met || life.inventory.length >= INVENTORY_MAX) return undefined
  let seed = 0
  for (const char of life.id + '/keeper') seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0
  const rng = createRng(seed)
  if (!rng.chance(KEEPER_CHANCE) || life.age < rng.int(16, 40)) return undefined
  const left = keepers.filter(({ itemId }) =>
    !world.flags[`keeper_${itemId}_gone`] && !world.flags[`keeper_${itemId}_sold`] && !life.inventory.some((item) => item.itemId === itemId))
  if (left.length === 0) return undefined
  const id = `keeper_${left[rng.int(0, left.length - 1)]!.itemId}`
  return world.flags[`${id}_known`] ? `${id}_again` : id
}

type World = GameState['world']
const flag = (itemId: string, state: 'gone' | 'sold') => `keeper_${itemId}_${state}`

/** How many lost hours are free. An hour on the Auctioneer's shelf is not. */
export function releasedHours(world: World): number {
  return keepers.filter(({ itemId }) => world.flags[flag(itemId, 'gone')]).length
}

/** Whether this Keeper is waiting at the door right now. */
const atTheDoor = (itemId: string, pending: string[]) => pending.some((id) => id === `keeper_${itemId}` || id === `keeper_${itemId}_again`)

/** Free every sold hour, then this many more, or as many as are left. A Keeper at your door keeps theirs. */
export function releaseHours(world: World, count: number, rng: Rng, pending: string[] = []): World {
  const flags = { ...world.flags }
  const free = (itemId: string) => {
    flags[flag(itemId, 'gone')] = true
    delete flags[flag(itemId, 'sold')]
  }
  for (const { itemId } of keepers) if (flags[flag(itemId, 'sold')]) free(itemId)
  const left = keepers.filter(({ itemId }) => !flags[flag(itemId, 'gone')] && !atTheDoor(itemId, pending))
  for (let i = 0; i < count && left.length > 0; i++) free(left.splice(rng.int(0, left.length - 1), 1)[0]!.itemId)
  return { ...world, flags }
}

/** The Pale Auctioneer sells one Keeper's hour, but never the Keeper at your door. */
export function sellHour(state: GameState, rng: Rng): GameState {
  const { world, pending } = state
  const left = keepers.filter(({ itemId }) => !world.flags[flag(itemId, 'gone')] && !world.flags[flag(itemId, 'sold')] &&
    !atTheDoor(itemId, pending))
  if (left.length === 0) return state
  const { itemId } = left[rng.int(0, left.length - 1)]!
  return {
    ...state,
    world: { ...world, flags: { ...world.flags, [flag(itemId, 'sold')]: true } },
    news: [...state.news, { year: world.year, text: 'Sold: one hour, one careful owner.' }].slice(-12),
  }
}
