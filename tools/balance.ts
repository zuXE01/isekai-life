import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from '../src/content'
import { simulateLives, type SimReport } from './sim'

type Targets = Record<string, [number, number, number]>
export function checkTargets(targets: Targets) {
  return Object.keys(targets).filter(k => {
    const [value, min, max] = targets[k]
    return !Number.isFinite(value) || value < min || value > max
  })
}
// Trigger paths verified separately in paths.test.ts and ascensions.test.ts.
// Every miss still counts against the three-event ceiling.
export const RARE_BY_DESIGN = new Set([
  'path_losing_control', // Repeated early doses until sanity hits zero.
  'ascend_heros_calling', // Hero plus Calamity kill and 70 karma.
  'ascend_crowning', // All three dungeon cores and -70 karma.
])
const milestones = new Set(['magic_mana_stirs','goblin_instinct','slime_instinct','evolve_slime','evolve_goblin'])
export function targets(r: SimReport): Targets {
  const pct = (n: number) => 100*n/r.lives.count
  const ranks = Object.entries(r.guild.rankCounts)
  const above = (names: string[]) => pct(ranks.reduce((sum,[id,n]) => sum+(names.includes(id)?n:0),0))*100/(r.guild.joinedPct || 1)
  return {
    stuck:[r.deathCauses.stuck ?? 0,0,0],
    taps:[r.taps.median,40,90],
    oldAge:[pct(r.deathCauses.old_age ?? 0),35,60],
    otherDeath:[pct(Math.max(0,...Object.entries(r.deathCauses).filter(([id])=>id!=='old_age').map(([,n])=>n))),0,25],
    rankC:[above(['C','B','A','S','S+']),8,100],
    rankA:[above(['A','S','S+']),1,100],
    mastery:[r.mastery.reachedRank3Pct,5,100],
    married:[r.people.marriedPct,25,45],
    heirs:[r.people.heirPct,3,12],
    peakGold:[r.economy.medianPeakGold,200,5000],
    endings:[Object.keys(r.endings).filter(id=>id!=='none').length,25,Infinity],
    unseen:[r.neverSeen.length,0,3],
    unlisted:[r.neverSeen.filter(id=>!RARE_BY_DESIGN.has(id)).length,0,0],
    frequent:[pct(Math.max(0,...Object.entries(r.eventLives).filter(([id])=>!milestones.has(id)).map(([,n])=>n))),0,60],
    advancedJob:[r.deep.advancedJobPct,8,100],
    homeOwner:[r.economy.homeOwnerPct,20,100],
    noMagic:[r.lives.neverAwakenedPct,15,25],
    completed:[r.story.arcFinishedPct,60,100],
    twoArcs:[r.story.twoArcsPct,30,100],
    classChanges:[r.lives.classChangePct,10,30],
    stage2:[r.lives.monsterStage2Pct,30,100],
    stage3:[r.lives.monsterStage3Pct,5,100],
    raceYouth:[100*Math.min(...Object.values(r.lives.raceSpecificShareFirst15)),50,100],
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const n = Number(process.argv[2] ?? 10000)
  if (!Number.isSafeInteger(n) || n <= 0) throw Error('Expected a positive life count')
  const r = simulateLives(n,1,loadContent())
  const measured = targets(r)
  const failures = checkTargets(measured)
  console.log('# Balance report\n\nSeed 1, ' + n + ' lives\n\n| Metric | Value | Minimum | Maximum | Result |\n|---|---:|---:|---:|---|')
  for (const [key,[v,min,max]] of Object.entries(measured))
    console.log('|',key,'|',v.toFixed(2),'|',min,'|',max,'|',failures.includes(key)?'Fail':'Pass','|')
  console.log('\nUnseen events include',r.neverSeen.join(', ') || 'none')
  console.log('\nOver 60% of lives',Object.entries(r.eventLives).filter(([id,count])=>!milestones.has(id)&&count>n*0.6).map(([id])=>id).join(', ') || 'none')
  if (failures.length) process.exitCode = 1
}
