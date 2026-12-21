import type { Content, Life, School } from './types'

export const ACTION_POINTS_PER_YEAR = 3

/** Mana grows fastest in early childhood (power-systems §3). */
export function manaMultiplier(age: number): 1 | 2 | 3 {
  if (age < 7) return 3
  if (age <= 12) return 2
  return 1
}

export function manaTrainGain(life: Life): number {
  return Math.round((2 + Math.floor(life.stats.mag / 20)) * manaMultiplier(life.age))
}

export function statTrainGain(value: number): number {
  return Math.max(1, Math.round((100 - value) / 15))
}

export function studyGain(life: Life, school: School): number {
  const gain = 10 + Math.floor(life.stats[school.stat] / 5)
  return life.cheatSkill === 'ledger_mind' ? Math.floor(gain * 1.5) : gain
}

export function trialDc(rank: number): number {
  return 10 + rank * 10
}

export function rankIn(life: Life, schoolId: string): number {
  return life.mastery[schoolId]?.rank ?? 0
}

export function casterLevels(life: Life, content: Content): number {
  return life.jobs.reduce((n, j) => n + (content.jobs.find((x) => x.id === j.jobId)?.caster ? j.level : 0), 0)
}

export function maxCircle(life: Life, school: School, content: Content): number {
  const rank = rankIn(life, school.id)
  if (school.kind === 'martial') return rank
  return Math.min(rank, 1 + Math.floor(casterLevels(life, content) / 5))
}

export function masteryTitle(school: School, rank: number): string | null {
  return rank >= 1 ? (school.titles[rank - 1] ?? null) : null
}

/** Learn every technique the life's mastery now allows (content order). */
export function learnTechniques(life: Life, content: Content): { life: Life; logs: string[] } {
  if (!life.magic.awakened) return { life, logs: [] }
  const known = new Set(life.techniques)
  const learned: string[] = []
  const logs: string[] = []
  for (const t of content.techniques) {
    if (known.has(t.id)) continue
    const school = content.schools.find((s) => s.id === t.school)
    if (!school || !life.magic.knownSchools.includes(school.id) || t.circle > maxCircle(life, school, content)) continue
    learned.push(t.id)
    logs.push(`You learned ${t.name}.`)
  }
  if (learned.length === 0) return { life, logs }
  return { life: { ...life, techniques: [...life.techniques, ...learned] }, logs }
}
