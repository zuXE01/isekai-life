import {routes,masters} from '../content/destiny'
import { weaponBonus,weaponStyle } from './weapons'
import { roles } from './career'
import { stagePower, traitsOf } from './vocation'
import { tree } from '../content/vocations'
import { growthBonus } from './adaptation'
import { encounter } from '../content/bestiary'
import { partyBonus } from './people'
import { characterLevel } from './effects'
import type { Rng } from './rng'
import { maxCircle, rankIn } from './training'
import { effectiveStat, weaponPower } from './gear'
import { pathBonus } from './paths'
import type { Content, Duelist, Dungeon, Life, Rank } from './types'

/** Id of the life's highest-rank martial school (content order breaks ties), or undefined at rank 0. */
export function bestMartialSchool(life: Life, content: Content): string | undefined {
  let best: string | undefined
  let bestRank = 0
  for (const s of content.schools) {
    if (s.kind !== 'martial') continue
    const r = rankIn(life, s.id)
    if (r > bestRank) {
      best = s.id
      bestRank = r
    }
  }
  return best
}

/** Situational sword bonuses share the same four-point budget as school bonuses. */
export function combatPower(life: Life, content: Content, context?: 'duel' | 'expedition'): number {
  const active = roles(life, content).combat
  const job = content.jobs.find((j) => j.id === active)
  const primary = life.vocation ? Math.max(...life.vocation.line.map(id => effectiveStat(life, tree[id]?.primary ?? 'str', content))) :
    job ? effectiveStat(life, job.primary, content) : Math.max(effectiveStat(life, 'str', content), effectiveStat(life, 'mag', content))
  let martial = 0
  let circle = 0
  for (const s of content.schools) {
    if (s.kind === 'martial') martial = Math.max(martial, rankIn(life, s.id))
    else circle = Math.max(circle, maxCircle(life, s, content))
  }
  const growth = growthBonus(life, content, 'battle') + (context ? growthBonus(life, content, context) : 0)
  const boon=life.skills.some(s=>s.skillId==='dragon_sovereign')?8:
    life.skills.some(s=>s.skillId==='shadow_monarch') && context==='expedition'?10:
    life.skills.some(s=>s.skillId==='sword_saint') && context==='duel'?10:
    life.skills.some(s=>s.skillId==='martial_emperor')?5:0
  const combo=life.skills.some(s=>s.skillId==='firestorm') && context==='expedition'?3:
    life.skills.some(s=>s.skillId==='lightning_blade') && context==='duel'?3:0
  const route=routes.find(r=>r.id===life.path?.pathId)
  const synergy=route && (active===route.job || life.vocation?.line.includes(route.job)) ? 3 : 0
  const own=traitsOf(life)
  const trait=stagePower(life)+(own.power??0)+(context?own[context]??0:0)+
    (context==='expedition' && life.people.some(p=>p.alive&&p.inParty)?own.party??0:0)
  const gift=route&&life.skills.some(s=>s.skillId===route.skill)?route.gift:undefined
  const apex=gift==='power'?9:gift && gift===context?14:0
  const learned=context?life.skills.reduce((n,s)=>n+(masters.find(m=>m.id===s.skillId&&m.focus===context)?.bonus??0),0):0
  const affinity=life.skills.some(s=>{
    if(!s.skillId.startsWith('lesson_'))return false
    const m=masters.find(x=>x.id===s.skillId)
    if(!m || ['Luciel','Chrona','Nerissa','Elowen','Ignara'].includes(m.name))return false
    return m.discipline===weaponStyle(life,content)?.type || m.discipline===life.enrollment
  })?2:0
  return trait + affinity + synergy + apex + learned + combo + boon + weaponBonus(life,content,context) + characterLevel(life) + primary + 5 * martial + 5 * circle + weaponPower(life, content) + pathBonus(life) + Math.min(4, growth)
}

export type Threat = Rank | 'Calamity' | 'Cataclysm'

const THREAT_BANDS: [number, Threat][] = [
  [220, 'Cataclysm'], [170, 'Calamity'], [130, 'S'], [100, 'A'], [80, 'B'], [60, 'C'], [40, 'D'], [20, 'E'],
]

export function threatRank(danger: number): Threat {
  for (const [min, rank] of THREAT_BANDS) if (danger >= min) return rank
  return 'F'
}

export function isBossFloor(dungeon: Dungeon, floor: number): boolean {
  return dungeon.bosses[String(floor)] !== undefined
}

export function floorDanger(dungeon: Dungeon, floor: number, dangerMod = 1): number {
  const base = (dungeon.baseDanger ?? 0) + floor * dungeon.dangerPerFloor
  return Math.round((isBossFloor(dungeon, floor) ? base * 1.5 : base) * dangerMod)
}

/** +10 if my school beats theirs, −10 if theirs beats mine, else 0. */
export function styleEdge(mine: string | undefined, theirs: string | undefined, content: Content): -10 | 0 | 10 {
  if (!mine || !theirs || mine === theirs) return 0
  const a = content.schools.find((s) => s.id === mine)
  const b = content.schools.find((s) => s.id === theirs)
  if (a?.beats === theirs) return 10
  if (b?.beats === mine) return -10
  return 0
}

export type FloorResult =
  | { kind: 'clear'; gold: number; xp: number; healthLoss: number }
  | { kind: 'retreat'; healthLoss: number }
  | { kind: 'deadly' }

export function resolveFloor(life: Life, content: Content, dungeon: Dungeon, floor: number, rng: Rng, dangerMod = 1): FloorResult {
  const enemy = encounter(content.regions, dungeon, floor, life.age,life)
  const score = rng.d100() + combatPower(life, content, 'expedition') + partyBonus(life) - floorDanger(dungeon, floor, dangerMod) - (enemy?.danger ?? 0)
  const paid = Math.min(floor, dungeon.rewardFloor ?? floor)
  const gold = dungeon.goldPerFloor * paid + (enemy?.bounty ?? 0)
  if (score >= 80) return { kind: 'clear', gold, xp: 15 * paid, healthLoss: 0 }
  if (score >= 40) return { kind: 'clear', gold, xp: 0, healthLoss: rng.int(5, 15) }
  if (score >= 10) return { kind: 'retreat', healthLoss: rng.int(20, 40) }
  return { kind: 'deadly' }
}

/** Whether at least 80 of the 100 rolls on this floor would be deadly. */
export function diveRisk(life: Life, content: Content, dungeon: Dungeon, floor: number): boolean {
  return floorDanger(dungeon, floor) - combatPower(life, content, 'expedition') - partyBonus(life) > 70
}

/** What you bring to a fight on an event card, party included. */
export function fightPower(life: Life, content: Content): number {
  return combatPower(life, content, 'duel') + partyBonus(life)
}

/** Whether at least 80 of the 100 rolls would be deadly. */
export function nearlyHopeless(life: Life, content: Content, power: number): boolean {
  return power - fightPower(life, content) > 60
}

/** A fight on an event card uses the same thresholds as a boss. */
export function resolveCardFight(life: Life, content: Content, power: number, rng: Rng): 'win' | 'driven' | 'deadly' {
  const score = rng.d100() + fightPower(life, content) - power
  return score >= 50 ? 'win' : score >= 20 ? 'driven' : 'deadly'
}

export function resolveDuel(life: Life, content: Content, duelist: Duelist, rng: Rng): { won: boolean; healthLoss: number } {
  const mine = rng.d100() + combatPower(life, content, 'duel') + styleEdge(bestMartialSchool(life, content), duelist.school, content)
  const theirs = rng.d100() + duelist.power
  return mine > theirs ? { won: true, healthLoss: 0 } : { won: false, healthLoss: rng.int(10, 25) }
}
