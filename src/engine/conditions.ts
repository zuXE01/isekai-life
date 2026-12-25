import { jobLevelOf } from './vocation'
import { rankIndex } from './guild'
import { betrothed } from './people'
import { masteryTitle, rankIn } from './training'
import { CLASS_RANK, effectiveStanding, standingReason } from './society'
import { evolutionChoiceReason } from './evolution'
import { adjustManaCost } from './skills'
import { pathOpen } from './paths'
import { INVENTORY_MAX } from './gear'
import { releasedHours } from './keepers'
import { seasonOf, tierCode } from './world'
import type { Choice, Content, GameState, Life, Requires, StatKey } from './types'

/** The world, plus the rest of the save when the caller has it. */
type Seen = Pick<GameState, 'world'> & Partial<Pick<GameState, 'seeds' | 'bloodline'>>

export function meetsRequires(life: Life, req: Requires | undefined, content: Content, state?: Seen): boolean {
  if (!req) return true
  if (req.canWed && !betrothed(life)) return false
  if (req.ownDeed && !state?.world.deeds.some((deed) => deed.id === req.ownDeed && deed.by === life.name &&
    deed.year >= state.world.year - life.age && (!state.bloodline || deed.generation === state.bloodline.generation))) return false
  if (req.minAge !== undefined && life.age < req.minAge) return false
  if (req.minBossKills && Object.keys(life.flags).filter(k => k.startsWith('boss_') && life.flags[k]).length < req.minBossKills) return false
  if (req.adultChild && !life.people.some(p => p.alive && p.role === 'child' && life.age - p.bornAt >= 18)) return false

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
  if (req.job && !req.job.some((id) => jobLevelOf(life, id) >= 0)) return false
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
      if (jobLevelOf(life, job) < level) return false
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
  if (req.anyRole && !life.people.some((p) => p.alive && req.anyRole!.includes(p.role))) return false
  if (req.minGold !== undefined && life.gold < req.minGold) return false
  if (req.minHours !== undefined && (!state || releasedHours(state.world) < req.minHours)) return false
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
  if (req.pathOpen && !pathOpen(life, req.pathOpen)) return false
  if (req.onPath && (!life.path || !req.onPath.includes(life.path.pathId))) return false
  if (req.maxStep !== undefined && (!life.path || life.path.step > req.maxStep)) return false
  if (req.minSanity !== undefined && (life.sanity ?? 100) < req.minSanity) return false
  if (req.maxSanity !== undefined && (life.sanity ?? 100) > req.maxSanity) return false
  if (req.inKingdom && !req.inKingdom.includes(life.kingdom)) return false
  if (req.standingAtMost !== undefined && tierCode(life) > req.standingAtMost) return false
  if (req.standingAtLeast !== undefined && tierCode(life) < req.standingAtLeast) return false
  if (req.ownsProperty !== undefined && (life.properties.length > 0) !== req.ownsProperty) return false
  if (req.minBusinessLevel !== undefined && !life.businesses.some((business) => business.level >= req.minBusinessLevel!)) return false
  if (req.memory && !req.memory.every((id) => life.memories.some((memory) => memory.id === id))) return false
  if (req.arcBranch) {
    const arc = life.arcs.find((entry) => entry.id === req.arcBranch!.id)
    if (!arc || arc.branch[req.arcBranch.key] !== req.arcBranch.value) return false
  }
  if (req.arcActive && !life.arcs.some((entry) => entry.id === req.arcActive && !entry.ended)) return false
  if (req.personTrait && !life.people.some((person) => person.alive &&
    person.traits.some((trait) => trait === req.personTrait!.trait) && (!req.personTrait!.role || person.role === req.personTrait!.role))) return false
  if (req.personRemembers && !life.people.some((person) => person.alive && person.remembers.includes(req.personRemembers!))) return false
  if (req.secretEnemy !== undefined &&
    life.people.some((person) => person.alive && person.regard < person.affinity - 40) !== req.secretEnemy) return false
  if (req.worldEvent && !state?.world.events.some((event) => {
    if (event.id !== req.worldEvent) return false
    const def = content.worldEvents.find((entry) => entry.id === event.id)
    return def?.kingdoms === 'all' || event.kingdom === life.kingdom || event.kingdoms?.includes(life.kingdom) === true
  })) return false
  if (req.worldFlag && !req.worldFlag.every((id) => Boolean(state?.world.flags[id]))) return false
  if (req.notWorldFlag && req.notWorldFlag.some((id) => Boolean(state?.world.flags[id]))) return false
  if (req.season && seasonOf(state?.world.year ?? 0) !== req.season) return false
  if (req.minFavour !== undefined && life.goddess.favour < req.minFavour) return false
  if (req.maxFavour !== undefined && life.goddess.favour > req.maxFavour) return false
  if (req.earthStrength !== undefined && life.earth.strength < req.earthStrength) return false
  if (req.earthStrengthMax !== undefined && life.earth.strength > req.earthStrengthMax) return false
  if (req.secret && life.secret?.id !== req.secret) return false
  if (req.dreamOf) {
    const arc = life.arcs.find((entry) => entry.id === req.dreamOf && !entry.ended)
    const seed = state?.seeds?.find((entry) => entry.id === req.dreamOf)
    const dueSoon = arc ? arc.nextAt - life.age <= 3 : Boolean(seed &&
      (seed.carry === 'bloodline' ? seed.from - state!.world.year : seed.from - life.age) <= 3)
    if (!dueSoon) return false
  }
  if (req.minMemoryCount !== undefined && life.memories.length < req.minMemoryCount) return false
  if (req.hasLivingPerson !== undefined && life.people.some((person) => person.alive) !== req.hasLivingPerson) return false
  if (req.mysteryChapter !== undefined && (state?.bloodline?.mystery?.chapter ?? 0) !== req.mysteryChapter) return false
  if (req.minMysteryChapter !== undefined && (state?.bloodline?.mystery?.chapter ?? 0) < req.minMysteryChapter) return false
  if (req.noGuild && life.guild) return false
  if (req.maxHealth !== undefined && life.health > req.maxHealth) return false
  if (req.minIdeas !== undefined && life.earth.introduced.length < req.minIdeas) return false
  if (req.inventorySpace && life.inventory.length >= INVENTORY_MAX) return false
  if (req.minHealth !== undefined && life.health < req.minHealth) return false
  return true
}

/** Leave out waiting cards about somebody who has died or left since they were dealt. */
export function dropStale(life: Life, pending: string[], content: Content): string[] {
  return pending.filter((id) => {
    const requires = content.eventsById.get(id)?.requires
    return meetsRequires(life, { hasRole: requires?.hasRole, anyRole: requires?.anyRole }, content)
  })
}

/** Why this choice cannot be taken, or null. Pass the world for choices that depend on it. */
export function choiceBlockReason(life: Life, choice: Choice, content: Content, world?: GameState['world']): string | null {
  const reason = blockReason(life, choice, content, world)
  return reason !== null && choice.locked ? choice.locked : reason
}

function blockReason(life: Life, choice: Choice, content: Content, world?: GameState['world']): string | null {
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
  if (world && req.notWorldFlag?.some((id) => world.flags[id])) return 'Too late for that'
  if (req.minHours !== undefined && world && releasedHours(world) < req.minHours) {
    return `Needs ${req.minHours} released hours (you have ${releasedHours(world)})`
  }
  if (req.minAge !== undefined && life.age < req.minAge) return `From age ${req.minAge}`
  if (req.inventorySpace && life.inventory.length >= INVENTORY_MAX) return 'Needs a free bag slot'
  if (req.minHealth !== undefined && life.health < req.minHealth) return `Needs ${req.minHealth} health`
  if (req.maxHealth !== undefined && life.health > req.maxHealth) return 'You are already well'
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
      if (jobLevelOf(life, id) >= level) continue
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
    return standingReason(life, req.minStanding)!
  }
  if (req.maxStanding !== undefined && effectiveStanding(life) > req.maxStanding) return 'You are accepted here'
  if (req.awakened !== undefined && life.magic.awakened !== req.awakened) return req.awakened ? 'Needs awakened magic' : 'Magic is already awakened'
  if (req.knowsSchool && !life.magic.knownSchools.includes(req.knowsSchool)) {
    return `Needs the ways of ${content.schools.find((school) => school.id === req.knowsSchool)?.name ?? req.knowsSchool}`
  }
  if (req.minTribeRank !== undefined && (life.tribeRank ?? -1) < req.minTribeRank) return `Needs tribe rank ${req.minTribeRank}`
  if (req.evolutionStage !== undefined && life.evolution.stage !== req.evolutionStage) return `Needs evolution stage ${req.evolutionStage}`
  if (req.pathOpen && !pathOpen(life, req.pathOpen)) return 'You already follow another path'
  if (req.onPath && (!life.path || !req.onPath.includes(life.path.pathId))) {
    const path = content.paths.find((entry) => entry.id === req.onPath![0])
    return `Needs the ${path?.name ?? req.onPath[0]}`
  }
  if (req.maxStep !== undefined && (!life.path || life.path.step > req.maxStep)) return `Needs Step ${req.maxStep}`
  if (req.minSanity !== undefined && (life.sanity ?? 100) < req.minSanity) return `Needs sanity ${req.minSanity}`
  if (req.maxSanity !== undefined && (life.sanity ?? 100) > req.maxSanity) return `Needs sanity at most ${req.maxSanity}`
  if (req.inKingdom && !req.inKingdom.includes(life.kingdom)) return 'Not in this kingdom'
  if (req.standingAtMost !== undefined && tierCode(life) > req.standingAtMost) return 'Your standing is too high'
  if (req.standingAtLeast !== undefined && tierCode(life) < req.standingAtLeast) return 'Your standing is too low'
  if (req.ownsProperty === true && life.properties.length === 0) return 'You need to own a property'
  if (req.ownsProperty === false && life.properties.length > 0) return 'You already own a property'
  if (req.minBusinessLevel !== undefined && !life.businesses.some((business) => business.level >= req.minBusinessLevel!)) {
    return `Needs a business at level ${req.minBusinessLevel}`
  }
  if (req.minBonds !== undefined && life.people.filter((p) => p.alive && p.affinity >= 60).length < req.minBonds) {
    return `Needs ${req.minBonds} close bonds`
  }
  if (req.minMemoryCount !== undefined && life.memories.length < req.minMemoryCount) return `Needs ${req.minMemoryCount} memory`
  if (req.hasLivingPerson === true && !life.people.some((person) => person.alive)) return 'No one is here to pay the price'
  return meetsRequires(life, req, content, world && { world }) ? null : 'Locked'
}
