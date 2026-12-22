import { meetsRequires } from './conditions'
import type { Rng } from './rng'
import type { Content, Ending, GameState, Life } from './types'
import { liquidateHoldings } from './holdings'
import { epitaph } from './memory'

export function oldAgeChance(age: number, lifespan: number): number {
  if (lifespan <= 0 || age < 0.8 * lifespan) return 0
  return Math.min(1, ((age - 0.8 * lifespan) / (0.3 * lifespan)) ** 2)
}

export function illnessChance(life: Life, lifespan: number, family: string, step: number): number {
  if (!lifespan || life.flags.demon_sovereign) return 0
  const years = Math.max(0, life.age - (family === 'kin' ? Math.max(40,lifespan / 2) : lifespan / 2))
  return Math.min(1, 0.0002 * years * step * Math.min(1, 100 / lifespan) * (life.flags.frail ? 2 : life.flags.hale ? 0.5 : 1))
}

export function checkDeath(life: Life, content: Content, rng: Rng, step = 1): string | null {
  if (life.health <= 0) return 'health'
  const race = content.races.find((r) => r.id === life.raceId)
  const ageForDeath = life.age + (life.flags.shortened ? 10 : 0)
  if (life.skills.some(s=>s.skillId==='true_immortal'))return null
  if (!life.flags.demon_sovereign && race && race.lifespan > 0 && rng.chance(oldAgeChance(ageForDeath, race.lifespan))) return 'old_age'
  const risk = race ? illnessChance(life, race.lifespan, race.family, step) : 0
  if (risk > 0 && rng.chance(risk)) return 'illness'
  return null
}

export function pickEnding(life: Life, content: Content, state?: GameState): Ending {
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
      if (!meetsRequires(life, req, content, state)) continue
    }
    if (!best || e.priority > best.priority) best = e
  }
  const result = best ?? content.endings.find((e) => !e.requires)
  if (!result) throw new Error('content has no fallback ending')
  return result
}

export function finishLife(state: GameState, content: Content): GameState {
  if (state.endingId) return state
  const ending = pickEnding(state.life, content, state)
  const liquidated = liquidateHoldings(state, content)
  const completedLife = {
    ...liquidated.life,
    flags: { ...liquidated.life.flags, [`ending_${ending.id}`]: true },
  }
  const life = { ...completedLife, epitaph: epitaph(completedLife, content) }
  const endingsUnlocked = state.meta.endingsUnlocked.includes(ending.id)
    ? state.meta.endingsUnlocked
    : [...state.meta.endingsUnlocked, ending.id]
  return {
    ...liquidated,
    life,
    endingId: ending.id,
    pending: [],
    chains: [],
    meta: {
      endingsUnlocked,
      recentEvents: [...state.meta.recentEvents, liquidated.life.seenEvents].slice(-3),
      totalLives: state.meta.totalLives + 1,
    },
  }
}
