import { rollCheck } from './checks'
import { choiceBlockReason } from './conditions'
import { applyEffects } from './effects'
import { fillNames } from './people'
import { rngFromState } from './rng'
import type { Content, Effects, GameState } from './types'

/** Resolve state.pending[0] with the given choice. Pure: returns a new state. */
export function resolveChoice(
  state: GameState,
  content: Content,
  choiceIndex: number,
): { state: GameState; logs: string[] } {
  const eventId = state.pending[0]
  if (eventId === undefined) throw new Error('no pending event')
  const event = content.eventsById.get(eventId)
  if (!event) throw new Error(`unknown event ${eventId}`)
  const choice = event.choices[choiceIndex]
  if (!Number.isInteger(choiceIndex) || !choice) throw new Error('bad choice')
  const blocked = choiceBlockReason(state.life, choice, content)
  if (blocked !== null) throw new Error(`choice unavailable: ${blocked}`)

  const rng = rngFromState(state.rngState)
  let effects: Effects | undefined
  let branchLog: string | undefined

  if (choice.check) {
    const branch = rollCheck(state.life, choice.check, rng, content).success ? choice.success : choice.failure
    effects = branch?.effects
    branchLog = branch?.log
  } else {
    const outcome = rng.pickWeighted((choice.outcomes ?? []).map((o) => ({ item: o, weight: o.chance })))
    effects = outcome?.effects
    branchLog = outcome?.log
  }

  const logs: string[] = []
  // Names in the choice's own log refer to the people as they were before its effects (a won-over rival is still named).
  if (branchLog) logs.push(fillNames(branchLog, state.life))

  let life = { ...state.life, mana: state.life.mana - (choice.manaCost ?? 0) }
  const chains = [...state.chains]
  if (effects) {
    const r = applyEffects(life, effects, content, rng)
    life = r.life
    logs.push(...r.logs)
    if (r.chain) chains.push({ id: r.chain.id, atAge: life.age + r.chain.inYears })
    if (r.death !== undefined) {
      life.alive = false
      life.deathCause = r.death
    }
    if (r.unlockEnding) life.flags = { ...life.flags, [`ending_${r.unlockEnding}`]: true }
  }

  if (life.alive && life.health <= 0) {
    life.alive = false
    life.deathCause = 'health'
  }

  life.seenEvents = life.seenEvents.includes(event.id) ? life.seenEvents : [...life.seenEvents, event.id]
  if (event.cooldown) life.cooldowns = { ...life.cooldowns, [event.id]: life.age + event.cooldown }
  life.log = [...life.log, ...logs.map((text) => ({ age: life.age, text: fillNames(text, life) }))]

  return {
    state: { ...state, life, chains, pending: state.pending.slice(1), rngState: rng.state() },
    logs,
  }
}
