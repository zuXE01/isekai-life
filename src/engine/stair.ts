import { STAIR, VOID_FLOOR } from '../content/stair'
import type { GameState, Life } from './types'

type World = GameState['world']

/** Dives restart from the last 5th floor reached. */
export const checkpoint = (deepest: number) => 5 * Math.floor(deepest / 5)

/** The floor a dive starts below. The Stair's landings are shared by every life in the save. */
export function startFloor(life: Life, world: World | undefined, dungeonId: string): number {
  if (dungeonId !== STAIR) return checkpoint(life.deepestFloor[dungeonId] ?? 0)
  return Object.keys(world?.flags ?? {}).reduce((deepest, flag) => {
    const floor = world!.flags[flag] ? Number(/^stair_landing_(\d+)$/.exec(flag)?.[1] ?? 0) : 0
    return Math.max(deepest, floor)
  }, 0)
}

/** Remember a cleared floor of the Stair for whoever comes next. */
export function reachFloor(state: GameState, floor: number): { world: World; logs: string[] } {
  let { world } = state
  const logs: string[] = []
  if (floor % 10 === 0 && !world.flags[`stair_landing_${floor}`]) {
    world = { ...world, flags: { ...world.flags, [`stair_landing_${floor}`]: true } }
    logs.push('You rest on the landing. Whoever comes next can start from here.')
  }
  if (floor === VOID_FLOOR && !world.flags.void_open) {
    const deed = {
      id: 'void_open', text: 'Reached the bottom of the Endless Stair, or at least a door.', by: state.life.name,
      generation: state.bloodline.generation, year: world.year,
    }
    world = { ...world, deeds: [...world.deeds, deed].slice(-50), flags: { ...world.flags, void_open: true } }
    logs.push('There is a door at the bottom. It opens onto your own street.')
  }
  return { world, logs }
}

/** Word of the Stair spreads once a Keeper mentions it or the first lantern chapter ends. */
export function hearOfStair(world: World): World {
  const { flags } = world
  return flags.stair_known || !(flags.stair_rumoured || flags.mystery_clue) ? world : { ...world, flags: { ...flags, stair_known: true } }
}
