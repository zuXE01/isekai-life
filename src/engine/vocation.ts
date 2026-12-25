import { ascensionOf, CAPS, EVOLVE_AT, FINAL_AT, tree, type Trait, skillTraits } from '../content/vocations'
import { choiceBlockReason } from './conditions'
import { effectiveStat } from './gear'
import type { Rng } from './rng'
import type { Content, Job, Life } from './types'

/** The class you hold now. Lives saved before permanent classes have none. */
export const classId = (life: Life) => life.vocation?.line.at(-1)

/** Class levels only. A job never makes you stronger. Older lives keep adding every level together. */
export function characterLevel(life: Life): number {
  const current = classId(life)
  return life.raceLevels + life.jobs.reduce((n, j) => n + (current && j.jobId !== current ? 0 : j.level), 0)
}

/** An evolved class still counts as every class it grew from. */
export function jobLevelOf(life: Life, id: string): number {
  const held = life.vocation?.line.includes(id) ? classId(life) : id
  return life.jobs.find(j => j.jobId === held)?.level ?? -1
}

export function levelCap(life: Life, id: string, content: Content): number {
  const node = id === classId(life) ? tree[id] : undefined
  return node ? CAPS[node.stage] : content.jobs.find(j => j.id === id)?.maxLevel ?? 0
}

export function xpNeed(life: Life, id: string, level: number): number {
  const step = Math.max(1, level)
  return id === classId(life) ? 100 * Math.min(step, 10) : 100 * step
}

export function traitsOf(life: Life): Trait {
  const total: Trait = {}
  const skills = new Set([life.cheatSkill, ...life.skills.map(s => s.skillId)])
  const own = [...(life.vocation?.line ?? []).map(id => tree[id]?.trait), ...[...skills].map(id => skillTraits[id])]
  for (const trait of own) {
    for (const [key, n] of Object.entries(trait ?? {}) as [keyof Trait, number][]) total[key] = (total[key] ?? 0) + n
  }
  return total
}

export const withWage = (life: Life, pay: number) => Math.floor(pay * (1 + (traitsOf(life).wage ?? 0) / 100))

/** Is the class one that lives away from battle? */
export const isPeaceful = (life: Life) => !!tree[classId(life) ?? '']?.peaceful

/** Each evolution is a jump in strength, on top of its trait. A peaceful class puts half its levels to use in a fight. */
export function stagePower(life: Life): number {
  if (isPeaceful(life)) return -Math.floor(jobLevelOf(life, classId(life)!) / 2)
  return [0, 0, 5, 12][life.vocation?.line.length ?? 0] ?? 12
}

function pick(life: Life, content: Content, rng: Rng, not?: string): Job | undefined {
  const list = content.racePaths.find(p => p.raceId === life.raceId)?.callings ?? []
  const open = content.jobs.filter(j => j.tier === 'base' && j.kind === 'combat' && list.includes(j.id) && j.id !== not)
  // Childhood training tilts the odds. It never decides them.
  return rng.pickWeighted(open.map(job => ({ item: job, weight: 10 + effectiveStat(life, job.primary, content) / 2 })))
}

const holding = (life: Life, job: Job): Life => ({
  ...life, jobs: [{ jobId: job.id, level: 1 }], xp: 0, focusJob: job.id, career: { version: 1, combat: job.id, bank: {} },
})

export function startCeremony(life: Life, content: Content, rng: Rng): { life: Life; logs: string[] } {
  const job = pick(life, content, rng)
  if (!job) return { life, logs: [] }
  return {
    life: { ...holding(life, job), vocation: { line: [job.id], ceremony: true } },
    logs: [`At the Awakening Ceremony, your class is revealed: ${job.name}.`],
  }
}

export function rerollClass(life: Life, content: Content, rng: Rng): { life: Life; logs: string[] } {
  const job = pick(life, content, rng, classId(life))
  if (!job) return { life, logs: [] }
  return {
    life: { ...holding(life, job), vocation: { line: [job.id], ceremony: true, rerolled: true } },
    logs: [`You asked the crystal to look again. Your class is ${job.name}.`],
  }
}

export function keepClass(life: Life): Life {
  return life.vocation?.ceremony ? { ...life, vocation: { line: life.vocation.line } } : life
}

/** A magic class wakes the magic it needs. */
export function needsMagic(life: Life): boolean {
  return !!life.vocation && !life.vocation.ceremony && !life.magic.awakened && life.vocation.line.some(id => tree[id]?.caster)
}

const STATS = { str: 'Strength', mag: 'Magic', cha: 'Charm', luk: 'Luck', kar: 'karma' }

/** Every form the current class can grow into, with what is still missing. */
export function nextClasses(life: Life, content: Content): { job: Job; reason?: string }[] {
  const current = classId(life)
  if (!current) return []
  const level = jobLevelOf(life, current)
  return Object.entries(tree).filter(([, n]) => n.from.includes(current)).flatMap(([id, n]) => {
    const job = content.jobs.find(j => j.id === id)
    if (!job) return []
    const at = n.stage === 2 ? EVOLVE_AT : FINAL_AT
    const why = (): string | undefined => {
      if (level < at) return `Needs class level ${at}`
      const route = ascensionOf(id)
      if (route) {
        if (life.flags.higher_calling) return 'You already hold another calling'
        return life.path?.pathId === route.id && life.path.step === 0 && life.path.digestion === 100
          ? undefined : `Needs ${route.path} at Step 0, fully digested`
      }
      for (const [key, n2] of Object.entries(n.needs?.minStat ?? {}) as [keyof typeof STATS, number][])
        if (life.stats[key] < n2) return `Needs ${STATS[key]} ${n2}`
      for (const [key, n2] of Object.entries(n.needs?.maxStat ?? {}) as [keyof typeof STATS, number][])
        if (life.stats[key] > n2) return `Needs ${STATS[key]} ${String(n2).replace('-', '−')} or lower`
      if (n.needs?.flag?.includes('conquered_any') && !life.flags.conquered_any) return 'Needs a conquered dungeon'
      if (n.needs?.flag?.some(f => f.startsWith('apex_') && !life.flags[f])) return 'Needs an invitation'
      if (n.needs?.inGuild && !life.guild) return 'Needs a guild'
      return n.needs ? choiceBlockReason(life, { label: '', requires: n.needs, outcomes: [] }, content) ?? undefined : undefined
    }
    return [{ job, reason: why() }]
  })
}

/** Swap the class for its next form. The level and stored XP carry over. */
export function evolveClass(life: Life, id: string, content: Content): Life {
  const old = classId(life)
  if (!old || !tree[id]?.from.includes(old) || !content.jobs.some(j => j.id === id)) return life
  return {
    ...life,
    // A soul that changes shape is shaken by it, whether the body or the class changed.
    flags: { ...life.flags, soul_shaken: true },
    vocation: { ...life.vocation!, line: [...life.vocation!.line, id] },
    jobs: life.jobs.map(j => j.jobId === old ? { ...j, jobId: id } : j),
    focusJob: life.focusJob === old ? id : life.focusJob,
    career: { version: 1, bank: {}, ...life.career, combat: id },
  }
}
