import { ages, yearsLost } from './ageing'
import { betrothed, fillNames, livingWithRole, makePerson, withAffinity } from './people'
import { CLASS_RANK, shiftClass } from './society'
import { evolve } from './evolution'
import { addItem } from './gear'
import { characterLevel, classId, levelCap, startCeremony, traitsOf, xpNeed } from './vocation'
import { adjustGold, adjustHealthLoss, hasSkill } from './skills'
import { addMemory, memoryLog } from './memory'
import { reactToRise } from './lives'
import type { Rng } from './rng'
import type { Content, Effects, Life } from './types'

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export { characterLevel }

export function gainXp(life: Life, amount: number, content: Content): { life: Life; logs: string[]; earned: number } {
  const focused = content.jobs.find((job) => job.id === life.focusJob)
  const isClass = !!life.vocation && life.focusJob === classId(life)
  const beasts = focused?.id === 'tamer' || focused?.id === 'beastlord' || (isClass && life.vocation!.line.includes('tamer'))
  const rate = (hasSkill(life, 'monster_whisperer') && beasts ? 1.5 : 1) * (isClass ? 1 + (traitsOf(life).xp ?? 0) / 100 : 1)
  const adjustedAmount = Math.floor(amount * rate)
  const next: Life = { ...life, jobs: life.jobs.map((j) => ({ ...j })), xp: life.xp + adjustedAmount }
  const logs: string[] = []
  const entry = next.jobs.find((j) => j.jobId === next.focusJob)
  const job = content.jobs.find((j) => j.id === next.focusJob)
  if (!entry || !job) return { life: { ...life }, logs, earned: 0 }

  while (
    next.xp >= xpNeed(next, job.id, entry.level) &&
    entry.level < levelCap(next, job.id, content) &&
    (life.vocation && !isClass || characterLevel(next) < 100)
  ) {
    next.xp -= xpNeed(next, job.id, entry.level)
    entry.level += 1
    logs.push(`${job.name} reached level ${entry.level}.`)
  }
  return { life: next, logs, earned: adjustedAmount }
}

export function applyEffects(
  life: Life,
  effects: Effects,
  content: Content,
  rng?: Rng,
): {
  life: Life
  logs: string[]
  chain?: { id: string; inYears: number }
  death?: string
  unlockEnding?: string
  story?: { arc?: Effects['arc']; seed?: Effects['seed']; deed?: Effects['deed']; introduceIdea?: string; releaseHours?: number }
} {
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
  if (effects.yearsLost) {
    if (ages(next, content)) next.flags.shortened = yearsLost(next) + effects.yearsLost
    else if (effects.agelessHealth) next.health = Math.max(1, next.health - effects.agelessHealth)
  }
  if (effects.unwrite && !next.unwritten) {
    const target = livingWithRole(next, 'friend')[0] ?? livingWithRole(next, 'sibling')[0]
    if (target) next = { ...next, unwritten: target, people: next.people.filter((p) => p !== target) }
  }
  if (effects.rewrite && next.unwritten) {
    const { unwritten, ...rest } = next
    next = { ...rest, people: [...next.people, { ...unwritten, inParty: false, affinity: clamp(unwritten.affinity + 20, -100, 100) }] }
    logs.push(`${unwritten.name} is at the door, asking why you look like that.`)
  }
  if (effects.addSkill && !next.skills.some((s) => s.skillId === effects.addSkill)) {
    const skill = content.skills.find((s) => s.id === effects.addSkill)
    if (skill) next.skills.push({ skillId: skill.id, tier: skill.tier })
  }
  if (effects.gainItem) {
    const item = content.items.find((entry) => entry.id === effects.gainItem)
    const gained = item && addItem(next, item.id, content)
    if (item && gained?.added) {
      next = gained.life
      logs.push(`You received ${item.name}.`)
    }
  }
  if (effects.expel) {
    next.guild = undefined
    next.questBoard = []
  }
  if (effects.marry) {
    const partner = betrothed(next)
    if (partner) {
      next.people = next.people.map((p) => p === partner ? { ...withAffinity(p, 10).person, role: 'spouse' } : p)
      next.flags.married = true
    }
  }
  if (effects.divorce) {
    next.people = next.people.map(p => p.alive && p.role === 'spouse'
      ? { ...p, role: 'friend', affinity: -20, inParty: false } : p)
    next.flags.married = false
  }
  if (effects.adopt && next.people.filter(p => p.alive && p.role === 'child').length < 6) {
    if (!rng) throw new Error('Adoption requires a random source')
    const child = makePerson(next, content, rng, 'child', { age: 3, affinity: 50 })
    next.people = [...next.people, child]
    logs.push(child.name + ' joined your family.')
  }
  if (effects.addPerson) {
    if (!rng) throw new Error('applyEffects: addPerson needs an rng')
    // Someone already with a lover or spouse gains a friend instead of a second partner.
    const partnered = next.people.some((p) => p.alive && (p.role === 'lover' || p.role === 'spouse'))
    const role = effects.addPerson.role === 'lover' && partnered ? 'friend' : effects.addPerson.role
    const acquaintances = next.people.filter(p => p.alive && ['friend', 'rival', 'lover'].includes(p.role))
    if (acquaintances.length < 12) next.people = [...next.people, makePerson(next, content, rng, role)]
  }
  if (effects.affinity) {
    const { role, delta, who } = effects.affinity
    const top = livingWithRole(next, role)[0]
    next.people = next.people.map((p) => {
      if (!p.alive || p.role !== role || (who !== 'all' && p !== top)) return p
      const r = withAffinity(p, delta)
      logs.push(...r.logs)
      return r.person
    })
  }
  if (effects.classShift !== undefined) {
    const oldClass = next.class
    const shifted = shiftClass(next, effects.classShift)
    next = shifted.life
    if (oldClass !== next.class && next.class && (!oldClass || CLASS_RANK[next.class] > CLASS_RANK[oldClass])) next = reactToRise(next)
    logs.push(...shifted.logs)
  }
  if (effects.classSet !== undefined && next.class !== undefined && next.class !== effects.classSet) {
    const oldClass = next.class
    next.class = effects.classSet
    if (CLASS_RANK[next.class] > CLASS_RANK[oldClass]) next = reactToRise(next)
    logs.push(`You rose from ${oldClass} to ${next.class}.`)
  }
  if (effects.standing !== undefined) {
    next.standing = {
      ...next.standing,
      [next.kingdom]: clamp((next.standing[next.kingdom] ?? 0) + effects.standing, -100, 100),
    }
  }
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
      logs.push(`You discovered ${school.name}. Enroll in Train to begin.`)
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
    next.standing = { ...next.standing, [next.kingdom]: clamp((next.standing[next.kingdom] ?? 0) - 30, -100, 100) }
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
    if (!rng) throw new Error('A class needs a random source')
    const started = startCeremony(next, content, rng)
    next = { ...started.life, flags: { ...next.flags, monster_calling: true } }
    logs.push(...started.logs)
  }
  if (effects.xp) {
    const r = gainXp(next, effects.xp, content)
    next = r.life
    logs.push(...r.logs)
  }
  if (effects.remember) {
    const text = fillNames(effects.remember.text, next, content)
    next = addMemory(next, { ...effects.remember, text })
    logs.push(memoryLog(text))
  }
  if (effects.forget && next.memories.length > 0) {
    const target = effects.forget === 'oldest'
      ? [...next.memories].sort((a, b) => a.weight - b.weight || a.age - b.age)[0]
      : next.memories.find((memory) => memory.id === effects.forget)
    if (target) {
      next.memories = next.memories.filter((memory) => memory !== target)
      logs.push(`You let go of ${target.text}.`)
    }
  }
  if (effects.favour !== undefined) {
    next.goddess = { ...next.goddess, favour: clamp(next.goddess.favour + effects.favour, -50, 50) }
  }
  if (effects.introduceIdea) {
    if (!next.earth.introduced.includes(effects.introduceIdea)) {
      next.earth = { ...next.earth, introduced: [...next.earth.introduced, effects.introduceIdea] }
      next.flags = { ...next.flags, [`introduced_${effects.introduceIdea}`]: true }
    }
  }
  if (effects.revealSecret && next.secret && !next.secret.revealed) {
    const secret = content.secrets.find((entry) => entry.id === next.secret?.id)
    next.secret = { ...next.secret, revealed: true }
    logs.push(secret?.revealText ?? `You learned the truth of ${secret?.name ?? 'your past'}.`)
    if (secret?.effects) {
      const applied = applyEffects(next, secret.effects, content, rng)
      next = applied.life
      logs.push(...applied.logs)
    }
  }
  if (effects.harm) {
    const target = effects.harm.who === 'top'
      ? next.people.filter((person) => person.alive).sort((a, b) => b.affinity - a.affinity)[0]
      : next.people.find((person) => person.alive && (
        person.id === effects.harm!.who || person.role === effects.harm!.who
      ))
    if (target) {
      const hurt = {
        ...target,
        affinity: clamp(target.affinity + (effects.harm.affinity ?? 0), -100, 100),
        regard: clamp(target.regard + (effects.harm.regard ?? effects.harm.affinity ?? 0), -100, 100),
        ...(effects.harm.health !== undefined ? { health: clamp(target.health - Math.max(0, effects.harm.health), 0, 100) } : {}),
        ...((effects.harm.death || (effects.harm.health !== undefined && target.health - effects.harm.health <= 0))
          ? { alive: false, inParty: false, diedAt: next.age } : {}),
      }
      next.people = next.people.map((person) => person.id === target.id ? hurt : person)
      if (target.role === 'spouse' && !hurt.alive) {
        next.flags.married = false
        next.flags.widowed = true
      }
      logs.push(effects.harm.text.replace(/\{name\}/g, target.name))
    } else {
      logs.push(effects.harm.text.replace(/\{name\}/g, 'someone'))
    }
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
    story: {
      ...(effects.arc ? { arc: effects.arc } : {}),
      ...(effects.seed ? { seed: effects.seed } : {}),
      ...(effects.deed ? { deed: effects.deed } : {}),
      ...(effects.releaseHours ? { releaseHours: effects.releaseHours } : {}),
      ...(effects.introduceIdea ? { introduceIdea: effects.introduceIdea } : {}),
    },
  }
}
