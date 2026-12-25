import { ages, yearsLost } from './ageing'
import { STEADY_SANITY } from './paths'
import type { Content, GameState } from './types'

export function secondDawn(state: GameState, content: Content): GameState {
  const { life, bloodline } = state
  if (life.alive || life.deathCause === 'the_door' || life.deathCause === 'departed' || life.cheatSkill !== 'second_dawn' || bloodline.dawnUsed) return state
  // An old body would only fail again next year, so it wakes at the edge of old age.
  const lifespan = content.races.find((race) => race.id === life.raceId)?.lifespan ?? 0
  const spare = Math.floor(0.8 * lifespan) - life.age
  const younger = ages(life, content) && spare < yearsLost(life)
  return {
    ...state,
    bloodline: { ...bloodline, dawnUsed: true },
    life: {
      ...life, alive: true, finalMoment: undefined, deathCause: undefined, health: 30,
      ...(life.deathCause === 'lost_control' ? { sanity: STEADY_SANITY } : {}),
      flags: { ...life.flags, ending_the_demon_sovereign: false, ...(younger ? { shortened: spare } : {}) },
      log: [...life.log, { age: life.age, text: "The goddess's gift held one more morning." + (younger ? ' Some of your years came back with it.' : '') }],
    },
  }
}
