import { growthBonus } from './adaptation'
import { rollCheck } from './checks'
import { sovereignOrHigher } from './tiers'
import type { Check, Content, Life } from './types'
import type { Rng } from './rng'

export function hasSkill(life: Life, id: string): boolean {
  if (life.skills.some((skill) => skill.skillId === id)) return true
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
  return cost > 0 && hasSkill(life, 'silent_casting') ? Math.ceil(cost / 2) : cost
}

export function checkBonus(life: Life, stat: Check['stat'], content: Content): number {
  const path = life.path && content.paths.find((entry) => entry.id === life.path!.pathId)
  const pathBonus = path?.stat === stat ? (10 - life.path!.step) * 4 : 0
  const sovereignBonus = hasSkill(life, 'eye_of_verdicts') ? 5 : 0
  return pathBonus + sovereignBonus + growthBonus(life, content, stat)
}

export function checkOdds(life: Life, check: Check, content: Content): number {
  const stat = check.stat === 'kar'
    ? life.stats.kar
    : life.stats[check.stat] + (life.equipped.accessory
      ? (() => {
          const owned = life.inventory.find((item) => item.uid === life.equipped.accessory)
          const item = owned && content.items.find((entry) => entry.id === owned.itemId)
          return item?.bonus?.stat === check.stat ? item.bonus.amount : 0
        })()
      : 0)
  const luck = life.stats.luk + (life.equipped.accessory
    ? (() => {
        const owned = life.inventory.find((item) => item.uid === life.equipped.accessory)
        const item = owned && content.items.find((entry) => entry.id === owned.itemId)
        return item?.bonus?.stat === 'luk' ? item.bonus.amount : 0
      })()
    : 0)
  const dc = check.dc + 50 - stat - Math.floor(luck / 10) - (check.bonus ?? 0) - checkBonus(life, check.stat, content)
  return Math.max(0.05, Math.min(0.95, (101 - dc) / 100))
}

export function tryEvolve(
  life: Life,
  content: Content,
  rng: Rng,
): { life: Life; logs: string[] } {
  if (life.raceLevels + life.jobs.reduce((total, entry) => total + entry.level, 0) < 60 || !life.flags.soul_shaken) {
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
