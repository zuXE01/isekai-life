import { birthFamily } from './people'
import { rollSecret } from './secrets'
import { createRng, type Rng } from './rng'
import type { Content, FamilyTier, GameState, Life, Meta, Race, StatKey } from './types'

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

const RARITY_WEIGHT = { common: 50, rare: 30, epic: 15, legendary: 5 } as const
const TIER_WEIGHT: { item: FamilyTier; weight: number }[] = [
  { item: 'peasant', weight: 55 },
  { item: 'merchant', weight: 25 },
  { item: 'noble', weight: 15 },
  { item: 'royal', weight: 5 },
]
const TIER_GOLD: Record<FamilyTier, number> = { peasant: 0, merchant: 50, noble: 300, royal: 2000 }

const STAT_KEYS: StatKey[] = ['str', 'mag', 'cha', 'luk']

/** Starting stats: 5–30 plus race mods (and any bloodline bonus), clamped; karma 0. */
export function rollStats(race: Race, rng: Rng, bonus: Partial<Record<StatKey, number>> = {}): Life['stats'] {
  const stats = { str: 0, mag: 0, cha: 0, luk: 0, kar: 0 }
  for (const k of STAT_KEYS) {
    stats[k] = clamp(rng.int(5, 30) + (race.statMods[k] ?? 0) + (bonus[k] ?? 0), 0, 100)
  }
  return stats
}

export function newGame(seed: number, content: Content, meta?: Meta, raceId?: string): GameState {
  const m: Meta = meta ?? { endingsUnlocked: [], recentEvents: [], totalLives: 0 }
  const rng = createRng(seed)

  const earthDeath = content.names.earthDeaths[rng.int(0, content.names.earthDeaths.length - 1)]
  const cheat = rng.pickWeighted(
    content.skills
      .filter((s) => s.cheat)
      .map((s) => ({ item: s, weight: RARITY_WEIGHT[s.rarity ?? 'common'] })),
  )
  if (!cheat) throw new Error('newGame: content has no cheat skills')
  const rolledRace = rng.pickWeighted(content.races.map((r) => ({ item: r, weight: r.weight })))
  const race=content.races.find(r=>r.id===raceId)??rolledRace
  if (!race) throw new Error('newGame: content has no selectable races')
  const sex: 'm' | 'f' = rng.chance(0.5) ? 'm' : 'f'
  const givenNames = content.names.given[sex]
  const name = givenNames[rng.int(0, givenNames.length - 1)]
  const kingdomPool = race.family === 'monstrous' && content.kingdoms.length > 0
    ? content.kingdoms.filter((entry) => entry.standing.monstrous === Math.max(...content.kingdoms.map((kingdom) => kingdom.standing.monstrous)))
    : content.kingdoms
  const chosenKingdom = kingdomPool[rng.int(0, kingdomPool.length - 1)]
  if (!chosenKingdom) throw new Error('newGame: content has no kingdoms')
  const kingdom = chosenKingdom.id
  const kingdomName = chosenKingdom.name
  const path = content.racePaths.find((entry) => entry.raceId === race.id)
  const raceFamily = race.family
  const familyStanding: Record<typeof raceFamily, number> = { kin: 40, beastblood: 10, monstrous: -60 }
  const familyTier = raceFamily === 'monstrous' ? 'peasant' : rng.pickWeighted(TIER_WEIGHT) ?? 'peasant'
  const className = familyTier === 'peasant' ? 'commoner' : familyTier

  const stats = rollStats(race, rng)

  const innate=race.id==='slime'||race.id==='elf'
  let life: Life = {
    id: `life-${seed}-${m.totalLives}`,
    name,
    sex,
    raceId: race.id,
    raceLevels: race.raceLevels,
    age: 0,
    alive: true,
    kingdom,
    origin: { earthDeath: earthDeath.id, kingdom, ...(raceFamily === 'monstrous' ? {} : { class: className }) },
    stats,
    health: 100,
    happiness: 70,
    gold: raceFamily === 'monstrous' ? 0 : TIER_GOLD[familyTier],
    cheatSkill: cheat.id,
    jobs: [],
    xp: 0,
    skills: [{ skillId: cheat.id, tier: cheat.tier }],
    flags: { [earthDeath.flag]: true },
    cooldowns: {},
    seenEvents: [],
    log: [{
      age: 0,
      text: (path?.rebirthLine ?? `You were reborn as a ${race.name} in ${kingdomName}.`)
        .replace(/\{race\}/g, race.name)
        .replace(/\{kingdom\}/g, kingdomName)
        .replace(/\{class\}/g, className),
    }],
    actionPoints: 3,
    manaMax: innate?8:0,
    mana: innate?8:0,
    magic: { awakened: innate, knownSchools: innate?[race.id==='elf'?'gale':'tide']:[], awakenRolls: 0 },
    evolution: { stage: 0, form: null, guise: false },
    standing: Object.fromEntries(content.kingdoms.map((entry) => [
      entry.id,
      Math.max(-100, Math.min(100, familyStanding[raceFamily] + 20 * entry.standing[raceFamily])),
    ])),
    ...(raceFamily === 'monstrous' ? {} : { class: className }),
    ...(race.id === 'goblin' ? { tribeRank: 1 } : {}),
    mastery: {},
    techniques: [],
    questBoard: [],
    deepestFloor: {},
    inventory: [],
    equipped: {},
    nextItemUid: 1,
    properties: [],
    businesses: [],
    nextHoldingUid: 1,
    people: [],
    memories: [],
    arcs: [],
    goddess: { favour: 0, boonUsed: false },
    earth: { strength: 1, introduced: [] },
  }

  life.people = birthFamily(life, content, rng)
  life = rollSecret(life, content, rng)
  const surnames = content.names.surnames
  const surname = surnames.length > 0 ? surnames[rng.int(0, surnames.length - 1)] : ''

  return {
    version: 9,
    seed,
    rngState: rng.state(),
    life,
    bloodline: { name: surname, generation: 1, inheritedBonus: {}, ancestors: [], mystery: { chapter: 0 } },
    meta: m,
    pending: [],
    chains: [],
    seeds: [],
    world: { year: 0, events: [], deeds: [], flags: {}, festivalsSeen: {} },
    news: [],
  }
}
