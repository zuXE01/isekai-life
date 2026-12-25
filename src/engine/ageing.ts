import type { Content, Life } from './types'

/** Whether old age can ever take this life. */
export function ages(life: Life, content: Content): boolean {
  if (life.flags.demon_sovereign || life.skills.some((skill) => skill.skillId === 'true_immortal')) return false
  return (content.races.find((race) => race.id === life.raceId)?.lifespan ?? 0) > 0
}

/** Years given away. Saves from before years were counted hold a plain true, worth ten. */
export function yearsLost(life: Life): number {
  const { shortened } = life.flags
  return typeof shortened === 'number' ? shortened : shortened ? 10 : 0
}
