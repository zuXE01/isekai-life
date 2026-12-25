import {storyWeight} from './director'
import { meetsRequires } from './conditions'
import type { Rng } from './rng'
import type { Content, GameEvent, GameState } from './types'

export function eligibleEvents(state: GameState, content: Content): GameEvent[] {
  const { life } = state
  return content.events.filter((e) => {
    if (life.age < e.ageRange[0] || life.age > e.ageRange[1]) return false
    if (e.chainOnly || e.kind === 'dream') return false
    if(e.id==='people_first_crush'&&life.people.some(p=>p.alive&&(p.role==='lover'||p.role==='spouse')))return false
    if (e.once && life.seenEvents.includes(e.id)) return false
    const cd = life.cooldowns[e.id]
    if (cd !== undefined && cd > life.age) return false
    return meetsRequires(life, e.requires, content, state)
  })
}

function effectiveWeight(e: GameEvent, state: GameState, content: Content): number {
  // Repeated events are less likely when a past life has already seen them.
  let w = e.weight
  const { career, focusJob } = state.life
  const active = [...state.life.vocation?.line ?? [], ...(career ? [career.combat, career.profession] : [focusJob])]
  if (active.some(id => id && e.tags?.includes(id))) w *= 2
  if (state.meta.recentEvents.some((list) => list.includes(e.id))) w *= 0.3
  if(e.requires?.secret && state.life.secret?.revealed===false && state.life.age>=12)w*=25
  return w*storyWeight(state,content,e)
}

export function pickEvents(state: GameState, content: Content, rng: Rng, count: number): string[] {
  const pool = eligibleEvents(state, content)
  const picked: string[] = []
  while (picked.length < count && pool.length > 0) {
    const chosen = rng.pickWeighted(pool.map((e) => ({ item: e, weight: effectiveWeight(e, state, content) })))
    if (!chosen) break
    picked.push(chosen.id)
    pool.splice(pool.indexOf(chosen), 1)
  }
  return picked
}
