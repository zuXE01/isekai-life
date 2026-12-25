import type { Content, Job, Life, StatKey } from './types'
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
