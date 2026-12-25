import { meetsRequires } from './conditions'
import type { Content, GameState } from './types'
import type { Rng } from './rng'

export function activeArcs(state: GameState) {
  return state.life.arcs.filter((arc) => !arc.ended)
}

export function startArcs(state: GameState, content: Content, rng: Rng): GameState {
  const limit = state.chains.some(chain => chain.id.startsWith('epilogue_ghost')) ? 1 : 2
  if (activeArcs(state).length >= limit) return state
  const race = content.arcs.filter((arc) => arc.kind === 'race' && arc.raceId === state.life.raceId)
  const remaining = content.arcs.filter((arc) => !race.includes(arc))
  for (const arc of [...race, ...remaining]) {
    if (activeArcs(state).length >= limit) break
    if (arc.id === 'the_restless_parent') continue
    if (state.life.arcs.some((entry) => entry.id === arc.id) || !meetsRequires(state.life, arc.trigger.requires, content, state)) continue
    if (!rng.chance(arc.trigger.chance)) continue
    const first = arc.beats[0]!
    const nextAt = state.life.age + rng.int(first.gap[0], first.gap[1])
    state = { ...state, life: { ...state.life, arcs: [...state.life.arcs, { id: arc.id, beat: 0, nextAt, branch: {} }] } }
  }
  return state
}

export function updateArc(
  state: GameState,
  effect: NonNullable<Content['events'][number]['choices'][number]['outcomes']>[number]['effects']['arc'],
  content: Content,
  rng: Rng,
): GameState {
  if (!effect) return state
  if (effect.start) {
    if (activeArcs(state).length >= 2 || state.life.arcs.some((arc) => arc.id === effect.start)) return state
    const definition = content.arcs.find((arc) => arc.id === effect.start)
    if (!definition) return state
    const first = definition.beats[0]!
    return {
      ...state,
      life: {
        ...state.life,
        arcs: [...state.life.arcs, {
          id: definition.id, beat: 0,
          nextAt: state.life.age + rng.int(first.gap[0], first.gap[1]), branch: {},
        }],
      },
    }
  }
  const id = effect.advance ?? effect.branch ?? effect.end
  const current = id ? state.life.arcs.find((arc) => arc.id === id) : undefined
  if (!current) return state
  const definition = content.arcs.find((arc) => arc.id === current.id)
  if (!definition) return state
  let completedMystery = false
  const arcs = state.life.arcs.map((arc) => {
    if (arc.id !== current.id) return arc
    let updated = arc
    if (effect.branch && effect.key && effect.value !== undefined) {
      updated = { ...updated, branch: { ...updated.branch, [effect.key]: effect.value } }
    }
    if (effect.end) {
      completedMystery = definition.kind === 'mystery' && effect.outcome !== 'faded'
      return { ...updated, ended: true, branch: { ...updated.branch, outcome: effect.outcome ?? 'complete' } }
    }
    if (!effect.advance) return updated
    const beat = updated.beat + 1
    if (beat >= definition.beats.length) {
      completedMystery = definition.kind === 'mystery' && effect.outcome !== 'faded'
      return { ...updated, beat, ended: true, branch: { ...updated.branch, outcome: 'complete' } }
    }
    const gap = definition.beats[beat]!.gap
    return { ...updated, beat, nextAt: state.life.age + rng.int(gap[0], gap[1]) }
  })
  return {
    ...state,
    life: { ...state.life, arcs },
    ...(completedMystery ? {
      bloodline: {
        ...state.bloodline,
        mystery: { chapter: Math.min(5, (state.bloodline.mystery?.chapter ?? 0) + 1) },
      },
    } : {}),
  }
}

export function fadeArc(state: GameState, id: string): GameState {
  return {
    ...state,
    life: { ...state.life, arcs: state.life.arcs.map((arc) =>
      arc.id === id ? { ...arc, ended: true, branch: { ...arc.branch, outcome: 'faded' } } : arc,
    ) },
  }
}
