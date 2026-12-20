import { makePerson, withAffinity } from './people'
import type { Rng } from './rng'
import type { Content, Effects, Life } from './types'

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export function characterLevel(life: Life): number {
  return life.raceLevels + life.jobs.reduce((n, j) => n + j.level, 0)
}

export function gainXp(life: Life, amount: number, content: Content): { life: Life; logs: string[] } {
  const next: Life = { ...life, jobs: life.jobs.map((j) => ({ ...j })), xp: life.xp + amount }
  const logs: string[] = []
  const entry = next.jobs.find((j) => j.jobId === next.focusJob)
  const job = content.jobs.find((j) => j.id === next.focusJob)
  if (!entry || !job) return { life: { ...life }, logs }

  while (
    next.xp >= 100 * entry.level &&
    entry.level < job.maxLevel &&
    characterLevel(next) < 100
  ) {
    next.xp -= 100 * entry.level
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
  if (effects.health !== undefined) next.health = clamp(next.health + effects.health, 0, 100)
  if (effects.happiness !== undefined) next.happiness = clamp(next.happiness + effects.happiness, 0, 100)
  if (effects.gold !== undefined) next.gold = Math.max(0, next.gold + effects.gold)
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
  if (effects.xp) {
    const r = gainXp(next, effects.xp, content)
    next = r.life
    logs.push(...r.logs)
  }

  return {
    life: next,
    logs,
    chain: effects.chainEvent ? { ...effects.chainEvent } : undefined,
    death: effects.death?.cause,
    unlockEnding: effects.unlockEnding,
  }
}
