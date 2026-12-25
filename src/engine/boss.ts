import { rollCheck } from './checks'
import { combatPower } from './combat'
import { partyBonus } from './people'
import type { Rng } from './rng'
import type { Boss, Content, Life } from './types'
import { hasSkill } from './skills'

export type BossResult =
  | { kind: 'win'; fateUsed?: true }
  | { kind: 'driven'; healthLoss: number; fateUsed?: true }
  | { kind: 'deadly' }

export function bossAhead(life: Life, content: Content): Boss | undefined {
  if (!life.dive) return undefined
  const floor = life.dive.floor + 1
  const boss = content.bosses.find((entry) => entry.dungeon === life.dive!.dungeonId && entry.floor === floor)
  return boss && !life.flags[`boss_${boss.dungeon}_${boss.floor}`] ? boss : undefined
}

export function resolveBossFight(life: Life, content: Content, boss: Boss, rng: Rng): BossResult {
  const score = rng.d100() + combatPower(life, content, 'expedition') + partyBonus(life) - boss.power
  if (score >= 50) return { kind: 'win' }
  if (score >= 20) return { kind: 'driven', healthLoss: rng.int(20, 40) }
  return { kind: 'deadly' }
}

export function resolveBossTrick(life: Life, content: Content, boss: Boss, rng: Rng): BossResult {
  const check = rollCheck(life, {
    ...boss.trick,
    bonus: hasSkill(life, 'monster_whisperer') ? 15 : 0,
  }, rng, content)
  const result: BossResult = check.success ? { kind: 'win' } : { kind: 'driven', healthLoss: rng.int(20, 40) }
  return check.fateUsed ? { ...result, fateUsed: true } : result
}

