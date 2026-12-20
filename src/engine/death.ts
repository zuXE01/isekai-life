import { meetsRequires } from './conditions'
import type { Rng } from './rng'
import type { Content, Ending, GameState, Life } from './types'

export function oldAgeChance(age: number, lifespan: number): number {
  if (lifespan <= 0 || age < 0.8 * lifespan) return 0
  return Math.min(1, ((age - 0.8 * lifespan) / (0.3 * lifespan)) ** 2)
}

export function checkDeath(life: Life, content: Content, rng: Rng): string | null {
  if (life.health <= 0) return 'health'
  const race = content.races.find((r) => r.id === life.raceId)
  if (!life.flags.demon_sovereign && race && race.lifespan > 0 && rng.chance(oldAgeChance(life.age, race.lifespan))) return 'old_age'
  return null
}

export function pickEnding(life: Life, content: Content): Ending {
  // An ending unlocked by an event takes precedence over priority rules.
  const unlocked = content.endings.find((e) => life.flags[`ending_${e.id}`] === true)
  if (unlocked) return unlocked

  let best: Ending | undefined
  for (const e of content.endings) {
    const req = e.requires
    if (req) {
      if (req.minAge !== undefined && life.age < req.minAge) continue
      if (req.maxAge !== undefined && life.age > req.maxAge) continue
      if (req.deathCause && !(life.deathCause !== undefined && req.deathCause.includes(life.deathCause))) continue
      if (!meetsRequires(life, req, content)) continue
    }
    if (!best || e.priority > best.priority) best = e
  }
  const result = best ?? content.endings.find((e) => !e.requires)
  if (!result) throw new Error('content has no fallback ending')
  return result
}

export function finishLife(state: GameState, content: Content): GameState {
  const ending = pickEnding(state.life, content)
  const endingsUnlocked = state.meta.endingsUnlocked.includes(ending.id)
    ? state.meta.endingsUnlocked
    : [...state.meta.endingsUnlocked, ending.id]
  return {
    ...state,
    endingId: ending.id,
    pending: [],
    chains: [],
    meta: {
      endingsUnlocked,
      recentEvents: [...state.meta.recentEvents, state.life.seenEvents].slice(-3),
      totalLives: state.meta.totalLives + 1,
    },
  }
}
