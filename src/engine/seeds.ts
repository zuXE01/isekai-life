import { meetsRequires } from './conditions'
import type { Content, GameState } from './types'

export function seedIsDue(state: GameState, seed: GameState['seeds'][number]): boolean {
  return seed.carry === 'bloodline' ? state.world.year >= seed.from : state.life.age >= seed.from
}

export function seedExpired(state: GameState, seed: GameState['seeds'][number]): boolean {
  const clock = seed.carry === 'bloodline' ? state.world.year : state.life.age
  return clock > seed.to + 10
}

export function eligibleSeed(state: GameState, content: Content): GameState['seeds'][number] | undefined {
  return state.seeds.find((seed) => {
    if (!seedIsDue(state, seed) || seedExpired(state, seed)) return false
    const event = content.eventsById.get(seed.event)
    return Boolean(event && meetsRequires(state.life, event.requires, content, state))
  })
}
