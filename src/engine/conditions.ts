import { rankIndex } from './guild'
import { masteryTitle, rankIn } from './training'
import type { Choice, Content, Life, Requires, StatKey } from './types'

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
  if (req.minMastery) {
    for (const [school, rank] of Object.entries(req.minMastery)) {
      if (rankIn(life, school) < rank) return false
    }
  }
  if (req.knowsTechnique && !req.knowsTechnique.every((t) => life.techniques.includes(t))) return false
  if (req.minMana !== undefined && life.mana < req.minMana) return false
  if (req.inGuild && !(life.guild && req.inGuild.includes(life.guild.guildId))) return false
  if (req.minGuildRank && !(life.guild && rankIndex(life.guild.rank) >= rankIndex(req.minGuildRank))) return false
  if (req.minFloor) {
    for (const [d, floor] of Object.entries(req.minFloor)) {
      if ((life.deepestFloor[d] ?? 0) < floor) return false
    }
  }
  if (req.hasRole && !req.hasRole.every((r) => life.people.some((p) => p.alive && p.role === r))) return false
  if (req.minChildren !== undefined && life.people.filter((p) => p.alive && p.role === 'child').length < req.minChildren) return false
  if (req.minBonds !== undefined && life.people.filter((p) => p.alive && p.affinity >= 60).length < req.minBonds) return false
  return true
}

/** Why a choice can't be picked right now, or null when it can. The first failing reason wins. */
export function choiceBlockReason(life: Life, choice: Choice, content: Content): string | null {
  const cost = choice.manaCost ?? 0
  if (life.mana < cost) return `Needs ${cost} mana`
  const req = choice.requires
  if (!req) return null
  if (req.minMana !== undefined && life.mana < req.minMana) return `Needs ${req.minMana} mana`
  if (req.minMastery) {
    for (const [id, rank] of Object.entries(req.minMastery)) {
      if (rankIn(life, id) >= rank) continue
      const school = content.schools.find((s) => s.id === id)
      const title = school ? masteryTitle(school, rank) : null
      return school && title ? `Needs ${school.name} ${title}` : 'Locked'
    }
  }
  if (req.knowsTechnique) {
    const missing = req.knowsTechnique.find((t) => !life.techniques.includes(t))
    if (missing !== undefined) {
      const t = content.techniques.find((x) => x.id === missing)
      return t ? `Needs ${t.name}` : 'Locked'
    }
  }
  if (req.inGuild && !(life.guild && req.inGuild.includes(life.guild.guildId))) {
    const g = content.guilds.find((x) => x.id === req.inGuild![0])
    return g ? `Needs ${g.name} membership` : 'Locked'
  }
  if (req.minGuildRank && !(life.guild && rankIndex(life.guild.rank) >= rankIndex(req.minGuildRank))) {
    return `Needs rank ${req.minGuildRank}`
  }
  if (req.minFloor) {
    for (const [id, floor] of Object.entries(req.minFloor)) {
      if ((life.deepestFloor[id] ?? 0) >= floor) continue
      const d = content.dungeons.find((x) => x.id === id)
      return d ? `Needs floor ${floor} of ${d.name}` : 'Locked'
    }
  }
  if (req.hasRole) {
    const missing = req.hasRole.find((r) => !life.people.some((p) => p.alive && p.role === r))
    if (missing !== undefined) return `Needs a ${missing}`
  }
  if (req.minChildren !== undefined && life.people.filter((p) => p.alive && p.role === 'child').length < req.minChildren) {
    return `Needs ${req.minChildren} children`
  }
  if (req.minBonds !== undefined && life.people.filter((p) => p.alive && p.affinity >= 60).length < req.minBonds) {
    return `Needs ${req.minBonds} close bonds`
  }
  return meetsRequires(life, req, content) ? null : 'Locked'
}
