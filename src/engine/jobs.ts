import { choiceBlockReason, meetsRequires } from './conditions'
import type { Content, Job, Life, StatKey } from './types'

export function jobCost(job: Job): number {
  return job.tier === 'base' ? 50 : job.tier === 'advanced' ? 200 : 0
}

function jobReason(life: Life, job: Job, content: Content): string | undefined {
  if (life.age < 12) return 'Too young · from age 12'
  if (life.jobs.length === 0) return 'Needs a Calling'
  if (life.jobs.some((entry) => entry.jobId === job.id)) return 'Already learned'
  if (life.vocation && (job.kind === 'combat' || job.tier !== 'base')) return 'Your class is permanent'
  if (job.vocation) return 'Only grows from a permanent class'
  if (job.tier === 'apex' && !life.flags[`apex_${job.id}_offered`]) return 'Needs an offer'
  for (const [id, level] of Object.entries(job.requires?.minJobLevel ?? {})) {
    if ((life.jobs.find((entry) => entry.jobId === id)?.level ?? -1) < level) {
      return `Needs ${content.jobs.find((entry) => entry.id === id)?.name ?? id} ${level}`
    }
  }
  for (const [stat, value] of Object.entries(job.minStats ?? {})) {
    if (life.stats[stat as StatKey] < value) {
      const name = stat === 'str' ? 'Strength' : stat === 'mag' ? 'Magic' : stat === 'cha' ? 'Charm' : stat === 'luk' ? 'Luck' : 'Karma'
      return `Needs ${name} ${value}`
    }
  }
  const reason = job.requires ? choiceBlockReason(life, { label: '', requires: job.requires, outcomes: [] }, content) : null
  if (reason) return reason
  if (job.caster && !life.magic.awakened) return 'Needs awakened magic'
  if (!meetsRequires(life, job.requires, content)) return 'Requirements not met'
  if (life.gold < jobCost(job)) return 'Not enough gold'
  return undefined
}

export function learnableJobs(life: Life, content: Content): Job[] {
  return content.jobs.filter((job) => jobReason(life, job, content) === undefined)
}

export function jobBlockReason(life: Life, job: Job, content: Content): string | undefined {
  return jobReason(life, job, content)
}
