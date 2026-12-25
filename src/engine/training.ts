import { classId, jobLevelOf, traitsOf } from './vocation'
import { tree } from '../content/vocations'
import { effectiveStanding } from './society'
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
  const gain = Math.floor((10 + Math.floor(life.stats[school.stat] / 5)) * (1 + (traitsOf(life).study ?? 0) / 100))
  return life.cheatSkill === 'ledger_mind' ? Math.floor(gain * 1.5) : gain
}

export function trialDc(rank: number): number {
  return 10 + rank * 10
}

export function rankIn(life: Life, schoolId: string): number {
  return life.mastery[schoolId]?.rank ?? 0
}

export function casterLevels(life: Life, content: Content): number {
  // Any class can study. A class without magic climbs at half the pace.
  if (life.vocation) return jobLevelOf(life, classId(life)!) / (life.vocation.line.some(id => tree[id]?.caster) ? 1 : 2)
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

export const ANNUAL_MASTERY = 10

/** Called before discovery and awakening. Years do not count as deliberate practice. */
export function schoolYears(life: Life, content: Content, years: number) {
  if (!life.magic.awakened || years <= 0) return { life, logs: [] }
  const mastery = { ...life.mastery }
  const lines: string[] = []
  const flags = {...life.flags}
  for (const school of content.schools) {
    if (school.id !== life.enrollment || !life.magic.knownSchools.includes(school.id)) continue
    const m = mastery[school.id] ?? { rank: 0, progress: 0 }
    if (m.rank >= school.maxRank || m.progress >= 100) continue
    const eligible = Math.min(years, life.age + years - (school.kind === 'magic' ? 5 : 6) + 1)
    if (eligible <= 0) continue
    const gain = Math.min(100 - m.progress, eligible * ANNUAL_MASTERY)
    const progress = m.progress + gain
    mastery[school.id] = { ...m, progress }
    if (!flags.bench_school) {
      flags.bench_school = school.id
      if (effectiveStanding(life) < 40) flags.river_school = true
    }
    if (progress === 100) flags.bench_trial = true
    lines.push(school.name + ' +' + gain + (progress === 100 ? ' (trial ready)' : ''))
  }
  return lines.length ? {life: {...life, mastery, flags}, logs: ['School year · ' + lines.join(' · ')]} : {life, logs: []}
}
