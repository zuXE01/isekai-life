import { combatPower, floorDanger } from './combat'
import { reduceLoss } from './gear'
import { partyBonus } from './people'
import { hasSkill } from './skills'
import { applyEffects } from './effects'
import type { Choice, Content, Dungeon, Life } from './types'
import { traitsOf } from './vocation'

const ALMOST_CERTAIN = 0.8

/** Something that turns aside a deadly floor before anyone falls. Matches deadlyDive in actions.ts. */
function shielded(life: Life): boolean {
  return hasSkill(life, 'quiet_step') || !!life.flags.goddess_fight ||
    (!!traitsOf(life).escape && life.age - Number(life.flags.slipped_away ?? -10) >= 10) ||
    (hasSkill(life, 'second_wind') && !life.flags.second_wind_used)
}

/** Who will almost certainly die on this floor of the Stair, counting wounds, protections and companions. */
export function diveWarning(life: Life, content: Content, dungeon: Dungeon, floor: number): string | undefined {
  // Being driven back costs 20-40 health, and a rough clear 5-15, as in resolveFloor.
  const fatal = (from: number, to: number) => {
    let dead = 0
    for (let loss = from; loss <= to; loss++) if (reduceLoss(loss, life, content) >= life.health) dead++
    return dead / (to - from + 1)
  }
  const edge = combatPower(life, content, 'expedition') + partyBonus(life) - floorDanger(dungeon, floor)
  const [driven, rough] = [fatal(20, 40), fatal(5, 15)]
  let deadly = 0
  let worn = 0
  for (let roll = 1; roll <= 100; roll++) {
    const score = roll + edge
    if (score < 10) deadly += 0.01
    else if (score < 40) worn += driven / 100
    else if (score < 80) worn += rough / 100
  }
  if (shielded(life)) deadly = 0
  const party = life.people.filter((p) => p.alive && p.inParty)
  const resurrects = hasSkill(life, 'lesson_luciel') && !life.flags.resurrection_spent
  const mine = resurrects ? 0 : worn + (party.length ? 0 : deadly)
  // Rounding keeps sums of hundredths on the right side of the line.
  if (Math.round(mine * 1e6) / 1e6 >= ALMOST_CERTAIN) return 'You will almost certainly die'
  if (party.length && Math.round(deadly * 1e6) / 1e6 >= ALMOST_CERTAIN) {
    const closest = party.reduce((best, p) => (p.affinity > best.affinity ? p : best))
    return `${closest.name} will almost certainly die`
  }
  return undefined
}

/** Whether an ordinary choice can end the life, by itself or through a wound this body cannot take. One that always does says so itself. */
export function couldKill(life: Life, choice: Choice, content: Content): boolean {
  const branches = [...(choice.outcomes ?? []), choice.success, choice.failure]
  if (branches.every((branch) => !branch || branch.effects?.death)) return false
  return branches.some((branch) => {
    const { death, health = 0 } = branch?.effects ?? {}
    return !!death || (health < 0 && applyEffects(life, { health }, content).life.health <= 0)
  })
}
