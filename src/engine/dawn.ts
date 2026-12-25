import type { GameState } from './types'

export function secondDawn(state: GameState): GameState {
  const { life, bloodline } = state
  if (life.alive || life.deathCause === 'the_door' || life.deathCause === 'departed' || life.cheatSkill !== 'second_dawn' || bloodline.dawnUsed) return state
  return {
    ...state,
    bloodline: { ...bloodline, dawnUsed: true },
    life: {
      ...life, flags: { ...life.flags, ending_the_demon_sovereign: false }, alive: true, finalMoment: undefined, deathCause: undefined, health: 30,
      log: [...life.log, { age: life.age, text: "The goddess's gift held one more morning." }],
    },
  }
}
