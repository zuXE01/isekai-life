import { EVOLVE_AT } from '../content/vocations'
import { characterLevel, traitsOf } from './vocation'
import { effectiveStat } from './gear'
import { growthBonus } from './adaptation'
import { rollCheck } from './checks'
import { sovereignOrHigher } from './tiers'
import type { Check, Content, Life } from './types'
import type { Rng } from './rng'

export function hasSkill(life: Life, id: string): boolean {
  if (life.skills.some((skill) => skill.skillId === id)) return true
  if (id === 'second_wind' && life.skills.some(s=>s.skillId==='unending_breath')) return true
  const evolved: Record<string, string> = {
    appraisal_eye: 'eye_of_verdicts',
    second_wind: 'unending_breath',
  }
  return life.cheatSkill === id && !(evolved[id] && life.skills.some((skill) => skill.skillId === evolved[id]))
}

export function shake(life: Life): Life {
  return { ...life, flags: { ...life.flags, soul_shaken: true } }
}

export function adjustGold(life: Life, delta: number): number {
  return delta > 0 && hasSkill(life, 'golden_touch') ? Math.floor(delta * 1.25) : delta
}

export function adjustHealthLoss(life: Life, loss: number): number {
  return loss > 0 && hasSkill(life, 'iron_body') ? Math.ceil(loss * 0.75) : loss
}

export function adjustManaCost(life: Life, cost: number): number {
  if(cost>0 && hasSkill(life,'lesson_ignara'))cost=Math.max(1,cost-1)
  if(cost>0 && hasSkill(life,'iron_tide'))cost=Math.max(1,cost-1)
  if(cost>0 && hasSkill(life,'archmage'))cost=Math.max(1,cost-3)
  if(cost>0)cost=Math.max(1,cost-(traitsOf(life).mana??0))
  return cost > 0 && hasSkill(life, 'silent_casting') ? Math.ceil(cost / 2) : cost
}

export function checkBonus(life: Life, stat: Check['stat'], content: Content): number {
  const path = life.path && content.paths.find((entry) => entry.id === life.path!.pathId)
  const pathBonus = path?.stat === stat ? (10 - life.path!.step) * 4 : 0
  const sovereignBonus = hasSkill(life, 'eye_of_verdicts') ? 5 : 0
  const trait = stat === 'kar' ? 0 : traitsOf(life)[stat] ?? 0
  return pathBonus + sovereignBonus + trait + growthBonus(life, content, stat)
}

export function checkOdds(life: Life, check: Check, content: Content): number {
  const stat = effectiveStat(life, check.stat, content)
  const luck = effectiveStat(life, 'luk', content)
  const dc = check.dc + 50 - stat - Math.floor(luck / 10) - (check.bonus ?? 0) - checkBonus(life, check.stat, content)
  return Math.max(0.05, Math.min(0.95, (101 - dc) / 100))
}

/** With one class for life the bar is its level alone, so monster levels give no head start. Older lives count every level. */
export const SOVEREIGN_LEVEL = (life: Life) => life.vocation ? EVOLVE_AT : 60
const sovereignLevel = (life: Life) => characterLevel(life) - (life.vocation ? life.raceLevels : 0)

export function tryEvolve(
  life: Life,
  content: Content,
  rng: Rng,
): { life: Life; logs: string[] } {
  if (sovereignLevel(life) < SOVEREIGN_LEVEL(life) || !life.flags.soul_shaken) {
    return { life, logs: [] }
  }
  if (life.skills.some((entry) => sovereignOrHigher(entry.tier))) {
    return { life, logs: [] }
  }
  const skill = life.skills.find((entry) => content.skills.some((skillDef) => skillDef.id === entry.skillId && skillDef.evolvesTo))
  const unique = skill && content.skills.find((entry) => entry.id === skill.skillId)
  if (!skill || !unique?.evolvesTo) return { life, logs: [] }
  const result = rollCheck(life, { stat: 'luk', dc: 60 }, rng, content)
  const { soul_shaken: _shaken, ...remainingFlags } = life.flags
  const flags = result.fateUsed ? { ...remainingFlags, fates_favor_used: true } : remainingFlags
  const success = result.success
  if (!success) {
    return { life: { ...life, flags }, logs: ['Something in you stirred, then settled.'] }
  }
  const sovereign = content.skills.find((entry) => entry.id === unique.evolvesTo)
  if (!sovereign) return { life: { ...life, flags }, logs: [] }
  return {
    life: {
      ...life,
      flags,
      skills: [...life.skills.filter((entry) => entry.skillId !== unique.id), { skillId: sovereign.id, tier: sovereign.tier }],
    },
    logs: [`Your ${unique.name} broke open and became ${sovereign.name}.`],
  }
}
