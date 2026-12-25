import type { Content, Life } from './types'

export const CLASS_RANK = { commoner: 0, merchant: 1, noble: 2, royal: 3 } as const
export type LifeClass = keyof typeof CLASS_RANK

export function classOf(life: Life): LifeClass | undefined {
  return life.class
}

export function standingTier(standing: number): 'feared' | 'tolerated' | 'accepted' {
  return standing < -20 ? 'feared' : standing < 40 ? 'tolerated' : 'accepted'
}

export function effectiveStanding(life: Life): number {
  const standing = life.standing[life.kingdom] ?? 0
  return life.evolution.guise ? Math.max(standing, 40) : standing
}

/** What most people here must think of you before they buy from you. */
export const TRADE_STANDING = 10
const signed = (n: number) => String(n).replace('-', '−')

/** Why this kingdom turns you away, or undefined when it does not. */
export function standingReason(life: Life, need: number): string | undefined {
  const have = effectiveStanding(life)
  if (have >= need) return undefined
  return have < -20 ? `People here fear you · needs standing ${signed(need)}, you have ${signed(have)}` : `Needs standing ${signed(need)} here · you have ${signed(have)}`
}

/** Standing needed to open a business. Beastblood folk start as outsiders everywhere, so being tolerated is enough. */
export function businessBar(life: Life, content: Content): number {
  return content.races.find((race) => race.id === life.raceId)?.family === 'beastblood' ? 0 : TRADE_STANDING
}

export function standingTierValue(life: Life): -2 | 0 | 1 {
  const tier = standingTier(effectiveStanding(life))
  return tier === 'feared' ? -2 : tier === 'accepted' ? 1 : 0
}

export function shiftClass(life: Life, delta: 1 | -1): { life: Life; logs: string[] } {
  if (!life.class || (life.class === 'royal' && delta > 0)) return { life, logs: [] }
  const rank = Math.max(0, Math.min(2, CLASS_RANK[life.class] + delta))
  const nextClass = (Object.keys(CLASS_RANK) as LifeClass[]).find((key) => CLASS_RANK[key] === rank)!
  if (nextClass === life.class) return { life, logs: [] }
  const rose = CLASS_RANK[nextClass] > CLASS_RANK[life.class]
  return {
    life: { ...life, class: nextClass, flags: { ...life.flags, [rose ? 'class_rose' : 'class_fell']: true } },
    logs: [`You ${rose ? 'rose' : 'fell'} to the ${nextClass} class.`],
  }
}
