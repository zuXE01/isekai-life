import type { Action } from './actions'
import type { Content, Life, StatKey } from './types'
import { equippedItem } from './gear'

type Growth = NonNullable<Life['growth']>
type Practice = NonNullable<Growth['skill']>
type Branch = Practice['branch']
export const disciplines = ['skill', 'magic', 'martial', 'sword'] as const
export type Discipline = typeof disciplines[number]
export const thresholds = [0, 4, 10] as const
export const cooldown = 2

// Only these authored effects can enter a roll. Saved games hold observations, never bonus values.
const paths = {
  skill: {
    study: ['Silver Tongue', 'cha', 'Charisma checks'],
    field: ['Fortune Sense', 'luk', 'Luck checks'],
  },
  magic: {
    study: ['Clear Mind', 'mag', 'Magic checks'],
    field: ['Spell Surge', 'battle', 'combat power'],
  },
  martial: {
    study: ['Rooted Stance', 'str', 'Strength checks'],
    field: ['Counterstep', 'battle', 'combat power'],
  },
  sword: {
    study: ['Mirror Blade', 'duel', 'duel rolls with a sword'],
    field: ['Rending Arc', 'expedition', 'dungeon and hunt rolls with a sword'],
  },
} as const

export const guidance = {
  skill: 'Work at a job for Charisma checks or take quests for Luck checks.',
  magic: 'Study for Magic checks or practice spells for combat power.',
  martial: 'Study for Strength checks or practice moves for combat power.',
  sword: 'Equip a sword or greatsword. Duels train Mirror Blade. Dungeon entries and hunts train Rending Arc.',
}

export function blade(life: Life, content: Content) {
  const type = equippedItem(life, 'weapon', content)?.weaponType
  return type === 'sword' || type === 'greatsword'
}

function sourceName(life: Life, content: Content, kind: Discipline, source: string) {
  if (kind === 'sword') return source === 'blade' ? 'Sword style' : undefined
  if (kind === 'skill') {
    const base = content.skills.find(s => s.id === life.cheatSkill)
    if (!base || source !== base.id) return
    return content.skills.find(s => (s.id === base.id || s.id === base.evolvesTo)
      && life.skills.some(k => k.skillId === s.id))?.name
  }
  if (!life.magic.awakened || !life.magic.knownSchools.includes(source) || !life.mastery[source]?.rank) return
  return content.schools.find(s => s.kind === kind && s.id === source)?.name
}

export function describeGrowth(life: Life, content: Content, kind: Discipline) {
  const p = life.growth?.[kind]
  if (!p) return
  const source = sourceName(life, content, kind, p.source)
  if (!source) return
  const [name, , effect] = paths[kind][p.branch]
  return {
    evidence: `${paths[kind].study[0]} ${p.study} · ${paths[kind].field[0]} ${p.field}`,
    title: p.stage ? `${source} · ${name} ${p.stage === 1 ? 'I' : 'II'}` : source,
    effect: p.stage ? `+${p.stage} to ${effect}` : 'Developing',
    progress: p.stage === 2 ? 'Complete' : p.study + p.field >= thresholds[p.stage + 1]
      ? 'Ready' : `${p.study + p.field}/${thresholds[p.stage + 1]}`,
  }
}

// A track specializes in the first school practiced. A later branch replaces the old effect.
function practice(life: Life, content: Content, kind: Discipline, source: string, branch: Branch): Life {
  if (!life.alive || life.health <= 0) return life
  const p: Practice = life.growth?.[kind] ?? { source, study: 0, field: 0, stage: 0, branch }
  if (source !== p.source || p.study + p.field >= 10 || !sourceName(life, content, kind, source)) return life
  return { ...life, growth: { ...life.growth, [kind]: { ...p, [branch]: p[branch] + 1 } } }
}

export function observeAction(life: Life, content: Content, action: Action): Life {
  switch (action.type) {
    case 'level_job':
    case 'quest':
      return practice(life, content, 'skill', life.cheatSkill, action.type === 'quest' ? 'field' : 'study')
    case 'study':
    case 'drill': {
      const school = content.schools.find(s => s.id === action.school)
      return school ? practice(life, content, school.kind, school.id, action.type === 'drill' ? 'field' : 'study') : life
    }
    case 'duel':
    case 'dive':
    case 'hunt':
      return blade(life, content) ? practice(life, content, 'sword', 'blade', action.type === 'duel' ? 'study' : 'field') : life
    default: return life
  }
}

export function observeTechnique(life: Life, content: Content, ids: string[]): Life {
  const t = content.techniques.find(t => ids.includes(t.id) && life.techniques.includes(t.id))
  const school = t && content.schools.find(s => s.id === t.school)
  return school ? practice(life, content, school.kind, school.id, 'field') : life
}

// Prefer the most evidence above threshold. Fixed ordering resolves ties without consuming RNG.
export function advanceGrowth(life: Life, content: Content): { life: Life; logs: string[] } {
  const growth = life.growth
  if (!growth || !life.alive || life.age - (growth.lastAge ?? -cooldown) < cooldown) return { life, logs: [] }
  let best = -1
  let winner: Discipline | undefined
  for (const kind of disciplines) {
    const p = growth[kind]
    if (!p || p.stage === 2 || !sourceName(life, content, kind, p.source)) continue
    const score = p.study + p.field - thresholds[p.stage + 1]
    if (score > best) { best = score; winner = kind }
  }
  if (!winner) return { life, logs: [] }
  const p = growth[winner]!
  const branch = p.study === p.field ? p.branch : p.study > p.field ? 'study' : 'field'
  const evolved: Practice = { ...p, branch, stage: p.stage === 0 ? 1 : 2 }
  const next = { ...life, growth: { ...growth, lastAge: life.age, [winner]: evolved } }
  const info = describeGrowth(next, content, winner)!
  const prior = describeGrowth(life, content, winner)!
  const line = 'Breakthrough! ' + prior.title + ' → ' + info.title + ' (' + info.effect + '). ' + info.evidence
  return { life: { ...next, breakthroughs: [...(life.breakthroughs ?? []), {age: life.age, text: line}].slice(-8) }, logs: [line] }
}

export function growthBonus(life: Life, content: Content, roll: StatKey | 'battle' | 'duel' | 'expedition') {
  if (!life.growth) return 0
  let bonus = 0
  for (const kind of disciplines) {
    const p = life.growth[kind]
    if (!p?.stage || paths[kind][p.branch][1] !== roll) continue
    if (kind === 'sword' && !blade(life, content)) continue
    if (sourceName(life, content, kind, p.source)) bonus += p.stage
  }
  return Math.min(roll === 'battle' ? 4 : 2, bonus)
}
