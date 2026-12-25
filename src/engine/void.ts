import { voidOrder } from '../content/void'
import { meetsRequires } from './conditions'
import { finaleCard } from './finale'
import { MORNING } from '../content/finale'
import type { Content, GameState } from './types'

/** The next thing to find in the Void: a new place, then whatever waits at the end of the road. */
export function nextVoidCard(state: GameState, content: Content): string {
  if (state.world.flags.tomorrow_came) return MORNING
  const last = finaleCard(state)
  const seen = (id: string) => state.life.seenEvents.includes(id)
  // Once somebody has met the Hero, every later life knows the way.
  if (state.world.flags.hero_met && !seen(last)) return last
  return voidOrder.find((id) => !seen(id) && meetsRequires(state.life, content.eventsById.get(id)?.requires, content, state)) ?? last
}
