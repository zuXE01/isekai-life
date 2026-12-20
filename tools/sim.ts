import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from '../src/content/index'
import { finishLife } from '../src/engine/death'
import { newGame } from '../src/engine/life'
import { resolveChoice } from '../src/engine/resolve'
import { createRng } from '../src/engine/rng'
import { advanceYear } from '../src/engine/year'
import { continueAsHeir, heirCandidates } from '../src/engine/heir'
import type { Content, GameState, Life, Meta, Rank } from '../src/engine/types'
import { choiceBlockReason } from '../src/engine/conditions'
import { availableActions, performAction, type ActionOption } from '../src/engine/actions'
import { bossAhead } from '../src/engine/boss'
import { combatPower } from '../src/engine/combat'
import { effectiveStat, itemOf, weaponPower } from '../src/engine/gear'
import { partyBonus } from '../src/engine/people'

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
  people: { marriedPct: number; medianChildren: number; companionDeaths: number; heirPct: number; maxGeneration: number }
  gear: { equippedPct: number; medianWeaponPower: number; soulForgedPct: number; bossesBeaten: number }
}

const TRAINING = new Set(['train_mana', 'train_stat', 'study', 'trial', 'level_job', 'rest'])
const PEOPLE = new Set(['meet', 'talk', 'gift', 'confess', 'marry', 'family', 'invite', 'dismiss'])
const ROMANCE = new Set(['confess', 'marry', 'family'])
const SHOP_ACTIONS = new Set(['buy', 'sell', 'equip', 'unequip', 'use_item'])

/**
 * The bot plays like a cautious player: in a dive it pushes on above 50 health; when hurt (below 50) it rests;
 * it only adventures at 70+ health; otherwise weights training 50, adventure 30, people 15 (none before 16;
 * an empty pool drops out),
 * and people actions are picked by kind first, romance and family 3× as often as the rest;
 * talk and gifts mostly go to the closest friend or lover.
 */
function botPick(enabled: ActionOption[], life: Life, rng: ReturnType<typeof createRng>, content: Content): ActionOption | undefined {
  const { health, age } = life
  const owned = life.inventory.map((item) => ({ owned: item, definition: itemOf(item, content) }))
  const buyable = enabled.flatMap((option) => {
    const action = option.action
    if (action.type !== 'buy') return []
    const item = content.items.find((candidate) => candidate.id === action.item)
    return item ? [{ option, item }] : []
  })
  const equippedWeapon = life.inventory.find((item) => item.uid === life.equipped.weapon)
  const currentWeaponPower = equippedWeapon ? itemOf(equippedWeapon, content)?.power ?? 0 : 0
  const weaponOwned = owned
    .filter((entry) => entry.definition?.slot === 'weapon' && (entry.definition.power ?? 0) > currentWeaponPower)
    .sort((a, b) => (b.definition?.power ?? 0) - (a.definition?.power ?? 0))[0]
  if (weaponOwned) {
    const equip = enabled.find((option) => option.action.type === 'equip' && option.action.uid === weaponOwned.owned.uid)
    if (equip) return equip
  }
  const bestWeaponBuy = buyable
    .filter((entry) => entry.item.slot === 'weapon' && entry.item.power! > currentWeaponPower && life.gold >= entry.item.price * 2 && !life.inventory.some((ownedItem) => ownedItem.itemId === entry.item.id))
    .sort((a, b) => (b.item.power ?? 0) - (a.item.power ?? 0))[0]
  if (bestWeaponBuy) return bestWeaponBuy.option

  const equippedArmor = life.inventory.find((item) => item.uid === life.equipped.armor)
  const currentGuard = equippedArmor ? itemOf(equippedArmor, content)?.guard ?? 0 : 0
  const armorOwned = owned
    .filter((entry) => entry.definition?.slot === 'armor' && (entry.definition.guard ?? 0) > currentGuard)
    .sort((a, b) => (b.definition?.guard ?? 0) - (a.definition?.guard ?? 0))[0]
  if (armorOwned) {
    const equip = enabled.find((option) => option.action.type === 'equip' && option.action.uid === armorOwned.owned.uid)
    if (equip) return equip
  }
  const bestArmorBuy = buyable
    .filter((entry) => entry.item.slot === 'armor' && entry.item.guard! > currentGuard && life.gold >= entry.item.price * 2 && !life.inventory.some((ownedItem) => ownedItem.itemId === entry.item.id))
    .sort((a, b) => (b.item.guard ?? 0) - (a.item.guard ?? 0))[0]
  if (bestArmorBuy) return bestArmorBuy.option

  const healing = content.items.find((item) => item.id === 'healing_draught')
  const healingOwned = life.inventory.filter((item) => item.itemId === 'healing_draught').length
  if (healing && healingOwned < 2 && life.gold >= healing.price * 2) {
    const buy = enabled.find((option) => option.action.type === 'buy' && option.action.item === healing.id)
    if (buy) return buy
  }
  const deeper = enabled.find((o) => o.action.type === 'dive_deeper')
  if (deeper || enabled.some((option) => option.action.type === 'boss_fight')) {
    if (health < 40) {
      const potion = enabled.find((option) => option.action.type === 'use_item' && option.label.includes('Healing Draught'))
      if (potion) return potion
    }
    const boss = bossAhead(life, content)
    if (boss) {
      if (combatPower(life, content) + partyBonus(life) >= boss.power + 10) {
        return enabled.find((option) => option.action.type === 'boss_fight')!
      }
      if (effectiveStat(life, boss.trick.stat, content) >= 50) return enabled.find((option) => option.action.type === 'boss_trick')!
      return enabled.find((option) => option.action.type === 'dive_retreat')!
    }
    return health >= 50 ? deeper! : enabled.find((o) => o.action.type === 'dive_retreat')!
  }
  const rest = enabled.find((o) => o.action.type === 'rest')
  if (rest && health < 50) return rest
  const train = enabled.filter((o) => TRAINING.has(o.action.type))
  const people = enabled.filter((o) => PEOPLE.has(o.action.type))
  const adventure = health >= 70 ? enabled.filter((o) => !TRAINING.has(o.action.type) && !PEOPLE.has(o.action.type) && !SHOP_ACTIONS.has(o.action.type)) : []
  const pools = [
    { item: train, weight: 50 },
    { item: adventure, weight: 30 },
    { item: people, weight: age < 16 ? 0 : 15 },
  ].filter((p) => p.item.length > 0)
  const pool = rng.pickWeighted(pools)
  if (!pool) {
    const useful = enabled.filter((option) => !SHOP_ACTIONS.has(option.action.type))
    return useful.length > 0 ? useful[rng.int(0, useful.length - 1)] : undefined
  }
  if (pool !== people) return pool[rng.int(0, pool.length - 1)]
  // People actions: pick the kind first, so romance and family are not drowned out by one Talk per person.
  const types = [...new Set(people.map((o) => o.action.type))]
  const type = rng.pickWeighted(types.map((t) => ({ item: t, weight: ROMANCE.has(t) ? 3 : 1 })))!
  const ofType = people.filter((o) => o.action.type === type)
  if (type === 'talk' || type === 'gift') {
    // Court the closest friend or lover, as a player chasing a family would.
    const target = life.people
      .filter((p) => p.alive && (p.role === 'friend' || p.role === 'lover'))
      .sort((a, b) => b.affinity - a.affinity)[0]
    const aimed = target && ofType.find((o) => 'person' in o.action && o.action.person === target.id)
    if (aimed && rng.chance(0.7)) return aimed
  }
  return ofType[rng.int(0, ofType.length - 1)]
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
  let married = 0
  let heirs = 0
  let companionDeaths = 0
  let maxGeneration = 1
  const childCounts: number[] = []
  const equipped: number[] = []
  const weaponPowers: number[] = []
  const soulForged: number[] = []
  let bossesBeaten = 0
  let carry: GameState | undefined

  for (let i = 0; i < n; i++) {
    let state = carry ?? newGame(rng.int(0, 0x7fffffff), content, meta)
    carry = undefined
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
        const selected = enabled.length > 0 ? botPick(enabled, state.life, rng, content) : undefined
        if (selected) {
          state = performAction(state, content, selected.action).state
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
    if (finished.life.flags.married) married++
    if (finished.life.flags.heir) heirs++
    childCounts.push(finished.life.people.filter((p) => p.role === 'child').length)
    companionDeaths += finished.life.log.filter((l) => l.text.includes('fell holding the line')).length
    maxGeneration = Math.max(maxGeneration, finished.bloodline.generation)
    equipped.push(finished.life.equipped.weapon || finished.life.equipped.armor || finished.life.equipped.accessory ? 1 : 0)
    weaponPowers.push(weaponPower(finished.life, content))
    soulForged.push(finished.life.inventory.some((item) => !!item.soulName) ? 1 : 0)
    bossesBeaten += Object.keys(finished.life.flags).filter((key) => key.startsWith('boss_') && finished.life.flags[key] === true).length
    const kids = heirCandidates(finished)
    if (!stuck && kids.length > 0 && rng.chance(0.5)) carry = continueAsHeir(finished, kids[0].id, content)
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
    people: {
      marriedPct: n > 0 ? (married / n) * 100 : 0,
      medianChildren: median(childCounts),
      companionDeaths,
      heirPct: n > 0 ? (heirs / n) * 100 : 0,
      maxGeneration,
    },
    gear: {
      equippedPct: n > 0 ? (equipped.reduce((a, b) => a + b, 0) / n) * 100 : 0,
      medianWeaponPower: median(weaponPowers),
      soulForgedPct: n > 0 ? (soulForged.reduce((a, b) => a + b, 0) / n) * 100 : 0,
      bossesBeaten,
    },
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
  console.log(`people: married ${r.people.marriedPct.toFixed(1)}%, median children ${r.people.medianChildren}, companion deaths ${r.people.companionDeaths}, heirs ${r.people.heirPct.toFixed(1)}%, max generation ${r.people.maxGeneration}`)
  console.log(`gear: equipped ${r.gear.equippedPct.toFixed(1)}%, median weapon power ${r.gear.medianWeaponPower}, soul-forged ${r.gear.soulForgedPct.toFixed(1)}%, bosses beaten ${r.gear.bossesBeaten}`)
  console.log(`dungeons: median deepest floor ${r.dungeons.medianDeepest}, conquered ${r.dungeons.conqueredPct.toFixed(1)}%`)
  console.log(`\nneverSeen (${r.neverSeen.length}): ${r.neverSeen.join(', ') || '-'}`)
}
