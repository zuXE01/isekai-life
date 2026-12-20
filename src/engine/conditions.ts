import { rankIndex } from './guild'
import { masteryTitle, rankIn } from './training'
import { CLASS_RANK, effectiveStanding } from './society'
import { evolutionChoiceReason } from './evolution'
import { adjustManaCost } from './skills'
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
  if (req.hasSkill && !req.hasSkill.every((s) => life.skills.some((x) => x.skillId === s))) return false
  if (req.cheatSkill && !req.cheatSkill.includes(life.cheatSkill)) return false
  if (req.minMastery) {
    for (const [school, rank] of Object.entries(req.minMastery)) {
      if (rankIn(life, school) < rank) return false
    }
  }
  if (req.knowsTechnique && !req.knowsTechnique.every((t) => life.techniques.includes(t))) return false
  if (req.minJobLevel) {
    for (const [job, level] of Object.entries(req.minJobLevel)) {
      if ((life.jobs.find((entry) => entry.jobId === job)?.level ?? -1) < level) return false
    }
  }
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
  if (req.minGold !== undefined && life.gold < req.minGold) return false
  if (req.minClass && (!life.class || CLASS_RANK[life.class] < CLASS_RANK[req.minClass])) return false
  if (req.maxClass && life.class && CLASS_RANK[life.class] > CLASS_RANK[req.maxClass]) return false
  if (req.hasClass !== undefined && Boolean(life.class) !== req.hasClass) return false
  if (req.minStanding !== undefined && effectiveStanding(life) < req.minStanding) return false
  if (req.maxStanding !== undefined && effectiveStanding(life) > req.maxStanding) return false
  if (req.awakened !== undefined && life.magic.awakened !== req.awakened) return false
  if (req.knowsSchool && !life.magic.knownSchools.includes(req.knowsSchool)) return false
  if (req.minTribeRank !== undefined && (life.tribeRank ?? -1) < req.minTribeRank) return false
  if (req.evolutionStage !== undefined && life.evolution.stage !== req.evolutionStage) return false
  if (req.form && (!life.evolution.form || !req.form.includes(life.evolution.form))) return false
  if (req.onPath && (!life.path || !req.onPath.includes(life.path.pathId))) return false
  if (req.maxStep !== undefined && (!life.path || life.path.step > req.maxStep)) return false
  if (req.minSanity !== undefined && (life.sanity ?? 100) < req.minSanity) return false
  if (req.maxSanity !== undefined && (life.sanity ?? 100) > req.maxSanity) return false
  return true
}

/** Why a choice can't be picked right now, or null when it can. The first failing reason wins. */
export function choiceBlockReason(life: Life, choice: Choice, content: Content): string | null {
  const cost = adjustManaCost(life, choice.manaCost ?? 0)
  if (life.mana < cost) return `Needs ${cost} mana`
  const req = choice.requires
  const evolveId = choice.success?.effects.evolve ?? choice.failure?.effects.evolve ??
    choice.outcomes?.find((outcome) => outcome.effects.evolve)?.effects.evolve
  if (evolveId) {
    const reason = evolutionChoiceReason(life, evolveId, content)
    if (reason) return reason
  }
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
      if (!life.magic.awakened) return 'Needs awakened magic'
      const t = content.techniques.find((x) => x.id === missing)
      return t ? `Needs ${t.name}` : 'Locked'
    }
  }
  if (req.minJobLevel) {
    for (const [id, level] of Object.entries(req.minJobLevel)) {
      if ((life.jobs.find((job) => job.jobId === id)?.level ?? -1) >= level) continue
      return `Needs ${content.jobs.find((job) => job.id === id)?.name ?? id} ${level}`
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
  if (req.minGold !== undefined && life.gold < req.minGold) return `Needs ${req.minGold} gold`
  if (req.minClass && (!life.class || CLASS_RANK[life.class] < CLASS_RANK[req.minClass])) return `Needs ${req.minClass} standing`
  if (req.maxClass && life.class && CLASS_RANK[life.class] > CLASS_RANK[req.maxClass]) return `Needs ${req.maxClass} class or lower`
  if (req.minStanding !== undefined && effectiveStanding(life) < req.minStanding) {
    return life.standing < -20 ? 'People here fear you' : 'You are not accepted here'
  }
  if (req.maxStanding !== undefined && effectiveStanding(life) > req.maxStanding) return 'You are accepted here'
  if (req.awakened !== undefined && life.magic.awakened !== req.awakened) return req.awakened ? 'Needs awakened magic' : 'Magic is already awakened'
  if (req.knowsSchool && !life.magic.knownSchools.includes(req.knowsSchool)) {
    return `Needs the ways of ${content.schools.find((school) => school.id === req.knowsSchool)?.name ?? req.knowsSchool}`
  }
  if (req.minTribeRank !== undefined && (life.tribeRank ?? -1) < req.minTribeRank) return `Needs tribe rank ${req.minTribeRank}`
  if (req.evolutionStage !== undefined && life.evolution.stage !== req.evolutionStage) return `Needs evolution stage ${req.evolutionStage}`
  if (req.onPath && (!life.path || !req.onPath.includes(life.path.pathId))) {
    const path = content.paths.find((entry) => entry.id === req.onPath![0])
    return `Needs the ${path?.name ?? req.onPath[0]}`
  }
  if (req.maxStep !== undefined && (!life.path || life.path.step > req.maxStep)) return `Needs Step ${req.maxStep}`
  if (req.minSanity !== undefined && (life.sanity ?? 100) < req.minSanity) return `Needs sanity ${req.minSanity}`
  if (req.maxSanity !== undefined && (life.sanity ?? 100) > req.maxSanity) return `Needs sanity at most ${req.maxSanity}`
  if (req.minBonds !== undefined && life.people.filter((p) => p.alive && p.affinity >= 60).length < req.minBonds) {
    return `Needs ${req.minBonds} close bonds`
  }
  return meetsRequires(life, req, content) ? null : 'Locked'
}
