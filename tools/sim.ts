import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from '../src/content/index'
import { finishLife } from '../src/engine/death'
import { newGame } from '../src/engine/life'
import { resolveChoice } from '../src/engine/resolve'
import { createRng } from '../src/engine/rng'
import { advanceYear } from '../src/engine/year'
import type { Content, Meta, Rank } from '../src/engine/types'
import { choiceBlockReason } from '../src/engine/conditions'
import { availableActions, performAction, type ActionOption } from '../src/engine/actions'

export interface SimReport {
  lives: number
  medianAge: number
  taps: { median: number; max: number }
  byRace: Record<string, number>
  byJob: Record<string, number>
  endings: Record<string, number>
  deathCauses: Record<string, number>
  neverSeen: string[]
  mastery: { medianTopRank: number; reachedRank3Pct: number }
  medianManaMax: number
  guild: { joinedPct: number; rankCounts: Partial<Record<Rank, number>> }
  dungeons: { medianDeepest: number; conqueredPct: number }
}

const TRAINING = new Set(['train_mana', 'train_stat', 'study', 'trial', 'level_job', 'rest'])

/**
 * The bot plays like a cautious player: in a dive it pushes on above 50 health; when hurt (below 50) it rests;
 * it only adventures at 70+ health; otherwise a coin flip between training and adventure.
 */
function botPick(enabled: ActionOption[], health: number, rng: ReturnType<typeof createRng>): ActionOption {
  const deeper = enabled.find((o) => o.action.type === 'dive_deeper')
  if (deeper) return health >= 50 ? deeper : enabled.find((o) => o.action.type === 'dive_retreat')!
  const rest = enabled.find((o) => o.action.type === 'rest')
  if (rest && health < 50) return rest
  const train = enabled.filter((o) => TRAINING.has(o.action.type))
  const adventure = health >= 70 ? enabled.filter((o) => !TRAINING.has(o.action.type)) : []
  const pool = train.length === 0 ? adventure : adventure.length === 0 ? train : rng.chance(0.5) ? train : adventure
  if (pool.length === 0) return enabled[rng.int(0, enabled.length - 1)]
  return pool[rng.int(0, pool.length - 1)]
}

const MAX_TAPS = 2000

const bump = (m: Record<string, number>, k: string) => {
  m[k] = (m[k] ?? 0) + 1
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0
  const s = [...xs].sort((a, b) => a - b)
  const mid = s.length >> 1
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export function simulateLives(
  n: number,
  seed: number,
  content: Content,
  options: { maxTaps?: number } = {},
): SimReport {
  const maxTaps = options.maxTaps ?? MAX_TAPS
  const maxSteps = maxTaps * 20
  const rng = createRng(seed)
  let meta: Meta = { endingsUnlocked: [], recentEvents: [], totalLives: 0 }
  const ages: number[] = []
  const tapCounts: number[] = []
  const byRace: Record<string, number> = {}
  const byJob: Record<string, number> = {}
  const endings: Record<string, number> = {}
  const deathCauses: Record<string, number> = {}
  const seen = new Set<string>()
  const topRanks: number[] = []
  const manaMaxes: number[] = []
  let joined = 0
  const rankCounts: Partial<Record<Rank, number>> = {}
  const deepest: number[] = []
  let conquered = 0

  for (let i = 0; i < n; i++) {
    let state = newGame(rng.int(0, 0x7fffffff), content, meta)
    let taps = 0
    let steps = 0
    while (state.life.alive && taps < maxTaps && steps < maxSteps) {
      steps++
      if (state.pending.length > 0) {
        const ev = content.eventsById.get(state.pending[0])
        const life = state.life
        const open = (ev?.choices ?? []).map((c, i) => (choiceBlockReason(life, c, content) === null ? i : -1)).filter((i) => i >= 0)
        const pick = open.length > 0 ? open[rng.int(0, open.length - 1)] : 0
        state = resolveChoice(state, content, pick).state
      } else {
        const enabled = availableActions(state, content).filter((o) => o.enabled)
        if (enabled.length > 0) {
          state = performAction(state, content, botPick(enabled, state.life.health, rng).action).state
        } else {
          state = advanceYear(state, content)
          taps++
        }
      }
    }
    const stuck = state.life.alive
    const finished = finishLife(state, content)
    meta = finished.meta
    ages.push(finished.life.age)
    tapCounts.push(taps)
    bump(byRace, finished.life.raceId)
    bump(byJob, finished.life.jobs[0]?.jobId ?? 'none')
    bump(endings, finished.endingId ?? 'none')
    bump(deathCauses, stuck ? 'stuck' : (finished.life.deathCause ?? 'unknown'))
    for (const id of finished.life.seenEvents) seen.add(id)
    topRanks.push(Object.values(finished.life.mastery).reduce((m, x) => Math.max(m, x.rank), 0))
    manaMaxes.push(finished.life.manaMax)
    if (finished.life.guild) {
      joined++
      rankCounts[finished.life.guild.rank] = (rankCounts[finished.life.guild.rank] ?? 0) + 1
    }
    deepest.push(Object.values(finished.life.deepestFloor).reduce((m, x) => Math.max(m, x), 0))
    if (finished.life.flags.conquered_any) conquered++
  }

  return {
    lives: n,
    medianAge: median(ages),
    taps: { median: median(tapCounts), max: tapCounts.reduce((a, b) => Math.max(a, b), 0) },
    byRace,
    byJob,
    endings,
    deathCauses,
    neverSeen: content.events.map((e) => e.id).filter((id) => !seen.has(id)),
    mastery: {
      medianTopRank: median(topRanks),
      reachedRank3Pct: n > 0 ? (topRanks.filter((r) => r >= 3).length / n) * 100 : 0,
    },
    medianManaMax: median(manaMaxes),
    guild: { joinedPct: n > 0 ? (joined / n) * 100 : 0, rankCounts },
    dungeons: { medianDeepest: median(deepest), conqueredPct: n > 0 ? (conquered / n) * 100 : 0 },
  }
}

function printCounts(title: string, m: Record<string, number>, total: number) {
  console.log(`\n${title}`)
  for (const [k, v] of Object.entries(m).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${k.padEnd(28)} ${String(v).padStart(7)}  ${((v / total) * 100).toFixed(1).padStart(5)}%`)
  }
}

function arg(name: string, fallback: number): number {
  const i = process.argv.indexOf(`--${name}`)
  const v = i >= 0 ? Number(process.argv[i + 1]) : fallback
  return Number.isFinite(v) ? v : fallback
}

const isEntry = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (isEntry) {
  const lives = arg('lives', 1000)
  const seed = arg('seed', 1)
  const r = simulateLives(lives, seed, loadContent())
  console.log(`lives ${r.lives}  seed ${seed}`)
  console.log(`median age at death ${r.medianAge}`)
  console.log(`taps median ${r.taps.median}  max ${r.taps.max}`)
  printCounts('races', r.byRace, r.lives)
  printCounts('first jobs', r.byJob, r.lives)
  printCounts('endings', r.endings, r.lives)
  printCounts('death causes', r.deathCauses, r.lives)
  console.log(`\nmastery: median top rank ${r.mastery.medianTopRank}, reached rank 3+ ${r.mastery.reachedRank3Pct.toFixed(1)}%`)
  console.log(`median manaMax ${r.medianManaMax}`)
  console.log(`guild: joined ${r.guild.joinedPct.toFixed(1)}%  final ranks ${JSON.stringify(r.guild.rankCounts)}`)
  console.log(`dungeons: median deepest floor ${r.dungeons.medianDeepest}, conquered ${r.dungeons.conqueredPct.toFixed(1)}%`)
  console.log(`\nneverSeen (${r.neverSeen.length}): ${r.neverSeen.join(', ') || '-'}`)
}
