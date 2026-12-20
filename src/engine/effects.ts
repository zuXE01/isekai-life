import { makePerson, withAffinity } from './people'
import { shiftClass } from './society'
import { evolve } from './evolution'
import { chooseMonsterCalling } from './callings'
import { adjustGold, adjustHealthLoss, hasSkill } from './skills'
import type { Rng } from './rng'
import type { Content, Effects, Life } from './types'

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export function characterLevel(life: Life): number {
  return life.raceLevels + life.jobs.reduce((n, j) => n + j.level, 0)
}

export function gainXp(life: Life, amount: number, content: Content): { life: Life; logs: string[] } {
  const focused = content.jobs.find((job) => job.id === life.focusJob)
  const adjustedAmount = hasSkill(life, 'monster_whisperer') && (focused?.id === 'tamer' || focused?.id === 'beastlord')
    ? Math.floor(amount * 1.5)
    : amount
  const next: Life = { ...life, jobs: life.jobs.map((j) => ({ ...j })), xp: life.xp + adjustedAmount }
  const logs: string[] = []
  const entry = next.jobs.find((j) => j.jobId === next.focusJob)
  const job = content.jobs.find((j) => j.id === next.focusJob)
  if (!entry || !job) return { life: { ...life }, logs }

  while (
    next.xp >= 100 * Math.max(1, entry.level) &&
    entry.level < job.maxLevel &&
    characterLevel(next) < 100
  ) {
    next.xp -= 100 * Math.max(1, entry.level)
    entry.level += 1
    logs.push(`${job.name} reached level ${entry.level}.`)
  }
  return { life: next, logs }
}

export function applyEffects(
  life: Life,
  effects: Effects,
  content: Content,
  rng?: Rng,
): { life: Life; logs: string[]; chain?: { id: string; inYears: number }; death?: string; unlockEnding?: string } {
  let next: Life = {
    ...life,
    stats: { ...life.stats },
    flags: { ...life.flags },
    skills: life.skills.map((s) => ({ ...s })),
    jobs: life.jobs.map((j) => ({ ...j })),
  }
  const logs: string[] = []

  for (const k of ['str', 'mag', 'cha', 'luk'] as const) {
    const d = effects[k]
    if (d !== undefined) next.stats[k] = clamp(next.stats[k] + d, 0, 100)
  }
  if (effects.kar !== undefined) next.stats.kar = clamp(next.stats.kar + effects.kar, -100, 100)
  if (effects.health !== undefined) {
    let delta = effects.health
    if (effects.health < 0) {
      const reduced = adjustHealthLoss(next, -effects.health)
      const armor = next.inventory.find((item) => item.uid === next.equipped.armor)
      const armorItem = armor && content.items.find((item) => item.id === armor.itemId)
      delta = -Math.max(1, reduced - (armorItem?.slot === 'armor' ? armorItem.guard ?? 0 : 0))
    }
    next.health = clamp(next.health + delta, 0, 100)
  }
  if (effects.happiness !== undefined) next.happiness = clamp(next.happiness + effects.happiness, 0, 100)
  if (effects.gold !== undefined) next.gold = Math.max(0, next.gold + adjustGold(next, effects.gold))
  if (effects.sanity !== undefined) next.sanity = clamp((next.sanity ?? 100) + effects.sanity, 0, 100)
  if (effects.digestion !== undefined && next.path) {
    next.path = { ...next.path, digestion: clamp(next.path.digestion + effects.digestion, 0, 100) }
  }
  if (effects.manaMax !== undefined) next.manaMax = clamp(Math.round(next.manaMax + effects.manaMax), 0, 999)
  if (effects.mana !== undefined) next.mana = next.mana + effects.mana
  next.mana = clamp(next.mana, 0, next.manaMax)
  if (effects.reputation !== undefined && next.guild) {
    next.guild = { ...next.guild, reputation: Math.max(0, Math.round(next.guild.reputation + effects.reputation)) }
  }
  if (effects.flag) Object.assign(next.flags, effects.flag)
  if (effects.addSkill && !next.skills.some((s) => s.skillId === effects.addSkill)) {
    const skill = content.skills.find((s) => s.id === effects.addSkill)
    if (skill) next.skills.push({ skillId: skill.id, tier: skill.tier })
  }
  if (effects.addPerson) {
    if (!rng) throw new Error('applyEffects: addPerson needs an rng')
    // Someone already with a lover or spouse gains a friend instead of a second partner.
    const partnered = next.people.some((p) => p.alive && (p.role === 'lover' || p.role === 'spouse'))
    const role = effects.addPerson.role === 'lover' && partnered ? 'friend' : effects.addPerson.role
    next.people = [...next.people, makePerson(next, content, rng, role)]
  }
  if (effects.affinity) {
    const { role, delta } = effects.affinity
    next.people = next.people.map((p) => {
      if (!p.alive || p.role !== role) return p
      const r = withAffinity(p, delta)
      logs.push(...r.logs)
      return r.person
    })
  }
  if (effects.classShift !== undefined) {
    const shifted = shiftClass(next, effects.classShift)
    next = shifted.life
    logs.push(...shifted.logs)
  }
  if (effects.standing !== undefined) next.standing = clamp(next.standing + effects.standing, -100, 100)
  if (effects.awaken && !next.magic.awakened) {
    next.magic = {
      ...next.magic,
      awakened: true,
      knownSchools: [...new Set([...next.magic.knownSchools, ...(next.raceId === 'elf' ? ['gale'] : [])])],
    }
    next.manaMax = 10
    next.mana = 10
  }
  if (effects.learnSchool && next.magic.awakened && !next.magic.knownSchools.includes(effects.learnSchool)) {
    const school = content.schools.find((item) => item.id === effects.learnSchool)
    if (school) {
      next.magic = { ...next.magic, knownSchools: [...next.magic.knownSchools, school.id] }
      logs.push(`You learned the ways of ${school.name}.`)
    }
  }
  if (effects.learnTechnique) {
    const technique = content.techniques.find((item) => item.id === effects.learnTechnique)
    const school = technique && content.schools.find((item) => item.id === technique.school)
    const rank = technique ? (next.mastery[technique.school]?.rank ?? 0) : 0
    if (technique && school && next.magic.knownSchools.includes(school.id) && technique.circle <= rank) {
      if (!next.techniques.includes(technique.id)) next.techniques = [...next.techniques, technique.id]
      logs.push(`You learned ${technique.name}.`)
    } else {
      logs.push('You could not hold it yet.')
    }
  }
  if (effects.unmask && next.evolution.guise) {
    next.evolution = { ...next.evolution, guise: false }
    next.standing = clamp(next.standing - 30, -100, 100)
    logs.push('Your guise fell away.')
  }
  if (effects.tribeRank !== undefined && next.raceId === 'goblin') {
    next.tribeRank = clamp((next.tribeRank ?? 0) + effects.tribeRank, 0, 5)
  }
  if (effects.evolve) {
    const result = evolve(next, effects.evolve, content)
    next = result.life
    logs.push(...result.logs)
  }
  if (effects.assignCalling && next.jobs.length === 0) {
    const job = chooseMonsterCalling(next, content)
    if (job) {
      next.jobs = [{ jobId: job.id, level: 1 }]
      next.focusJob = job.id
      next.flags = { ...next.flags, monster_calling: true }
      logs.push(`Your instinct settled on the ${job.name} Calling.`)
    }
  }
  if (effects.xp) {
    const r = gainXp(next, effects.xp, content)
    next = r.life
    logs.push(...r.logs)
  }
  if (!next.magic.awakened) {
    next.mana = 0
    next.manaMax = 0
  }

  return {
    life: next,
    logs,
    chain: effects.chainEvent ? { ...effects.chainEvent } : undefined,
    death: effects.death?.cause,
    unlockEnding: effects.unlockEnding,
  }
}
