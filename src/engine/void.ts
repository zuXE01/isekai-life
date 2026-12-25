import { VOID_QUIET, voidOrder } from '../content/void'
import { meetsRequires } from './conditions'
import type { Content, GameState } from './types'

/** The next thing to find in the Void: the first place this life has not seen, or the quiet street. */
export function nextVoidCard(state: GameState, content: Content): string {
  return voidOrder.find((id) => !state.life.seenEvents.includes(id) &&
    meetsRequires(state.life, content.eventsById.get(id)?.requires, content, state)) ?? VOID_QUIET
}
