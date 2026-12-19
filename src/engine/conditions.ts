import type { Content, Life, Requires, StatKey } from './types'

export function meetsRequires(life: Life, req: Requires | undefined, content: Content): boolean {
  if (!req) return true

  if (req.minStat) {
    for (const [k, v] of Object.entries(req.minStat)) {
      if (life.stats[k as StatKey] < v) return false
    }
  }
  if (req.maxStat) {
    for (const [k, v] of Object.entries(req.maxStat)) {
      if (life.stats[k as StatKey] > v) return false
    }
  }
  if (req.race && !req.race.includes(life.raceId)) return false
  if (req.raceFamily) {
    const race = content.races.find((r) => r.id === life.raceId)
    if (!race || !req.raceFamily.includes(race.family)) return false
  }
  if (req.job && !life.jobs.some((j) => req.job!.includes(j.jobId))) return false
  if (req.noJob !== undefined && (life.jobs.length === 0) !== req.noJob) return false
  if (req.flag && !req.flag.every((f) => Boolean(life.flags[f]))) return false
  if (req.notFlag && req.notFlag.some((f) => Boolean(life.flags[f]))) return false
  if (req.familyTier && !req.familyTier.includes(life.origin.familyTier)) return false
  if (req.hasSkill && !req.hasSkill.every((s) => life.skills.some((x) => x.skillId === s))) return false
  if (req.cheatSkill && !req.cheatSkill.includes(life.cheatSkill)) return false
  return true
}
