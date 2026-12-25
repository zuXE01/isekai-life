import type { Content, Job, Life, StatKey } from './types'
import type { Rng } from './rng'
import { effectiveStat } from './gear'

export function jobFit(life: Life, job: Job, content?: Content): number | null {
  let fit = 0
  for (const [key, minimum] of Object.entries(job.minStats ?? {})) {
    const gap = (content ? effectiveStat(life, key as StatKey, content) : life.stats[key as StatKey]) - minimum
    if (gap < 0) return null
    fit += gap
  }
  return fit
}

export function jobsOpen(life: Life, content: Content): { job: Job; missing: Partial<Record<StatKey, number>> }[] {
  return content.jobs.filter((job) => job.tier === 'base').map((job) => {
    const missing: Partial<Record<StatKey, number>> = {}
    for (const [key, minimum] of Object.entries(job.minStats ?? {})) {
      const gap = minimum - effectiveStat(life, key as StatKey, content)
      if (gap > 0) missing[key as StatKey] = gap
    }
    return { job, missing }
  })
}

export function pickCalling(
  life: Life,
  content: Content,
  rng: Rng,
): { job: Job | undefined; faint: boolean } {
  const path = content.racePaths.find((item) => item.raceId === life.raceId)
  const candidates = content.jobs.filter((job) =>
    job.tier === 'base' && job.awakenable && path?.callings.includes(job.id),
  )
  const qualified = candidates
    .map((job) => ({ job, fit: jobFit(life, job, content) }))
    .filter((entry): entry is { job: Job; fit: number } => entry.fit !== null)
  if (qualified.length > 0) {
    const best = Math.max(...qualified.map((entry) => entry.fit))
    const tied = qualified.filter((entry) => entry.fit === best)
    return { job: rng.pickWeighted(tied.map((entry) => ({ item: entry.job, weight: 1 })) ), faint: false }
  }
  const fallback = candidates.sort((a, b) => life.stats[b.primary] - life.stats[a.primary])[0]
  return { job: fallback, faint: Boolean(fallback) }
}

export function chooseMonsterCalling(life: Life, content: Content): Job | undefined {
  const path = content.racePaths.find((item) => item.raceId === life.raceId)
  const candidates = content.jobs.filter((job) => path?.callings.includes(job.id) && job.tier === 'base')
  return candidates.sort((a, b) => {
    const fitA = jobFit(life, a, content)
    const fitB = jobFit(life, b, content)
    return (fitB ?? -Infinity) - (fitA ?? -Infinity) || effectiveStat(life, b.primary, content) - effectiveStat(life, a.primary, content)
  })[0]
}
