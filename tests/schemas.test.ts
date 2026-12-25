import { describe, expect, it } from 'vitest'
import { EffectsSchema, GameEventSchema, ChoiceSchema, RaceSchema, DungeonSchema, GuildSchema, DuelistSchema, QuestTemplateSchema, ItemSchema, BossSchema, PathSchema, KingdomSchema, PropertySchema, BusinessSchema, RequiresSchema, ArcSchema } from '../src/schemas/content'
import { makeContent, makeLife, makePerson, makeState } from './helpers/fixtures'
import { GameStateSchema } from '../src/schemas/state'
import type { GameState, GameEvent } from '../src/engine/types'

const event: GameEvent = {
  id: 'ev_001',
  title: 'A Strange Stone',
  text: 'You find a glowing stone.',
  ageRange: [3, 10],
  weight: 5,
  once: true,
  requires: { minStat: { mag: 5 }, notFlag: ['cursed'] },
  choices: [
    {
      label: 'Touch it',
      check: { stat: 'mag', dc: 20 },
      success: { effects: { mag: 2, xp: 5 }, log: 'It hums.' },
      failure: { effects: { health: -5 } },
    },
    { label: 'Leave', outcomes: [{ chance: 1, effects: { happiness: -1 } }] },
  ],
}

const state: GameState = {
  version: 9,
  seed: 42,
  rngState: 123456,
  life: {
    id: 'life_1',
    name: 'Alden',
    sex: 'm',
    raceId: 'human',
    class: 'noble',
    standing: { verdane: 40 },
    kingdom: 'verdane',
    magic: { awakened: true, knownSchools: ['flame'], awakenRolls: 2 },
    evolution: { stage: 0, form: null, guise: false },
    raceLevels: 1,
    age: 0,
    alive: true,
    origin: { earthDeath: 'bus', kingdom: 'Varnoth' },
    stats: { str: 10, mag: 10, cha: 10, luk: 10, kar: 0 },
    health: 100,
    happiness: 50,
    gold: 0,
    cheatSkill: 'sk_1',
    jobs: [],
    xp: 0,
    skills: [{ skillId: 'sk_1', tier: 'unique' }],
    flags: { a: true, b: 2 },
    cooldowns: {},
    seenEvents: [],
    log: [{ age: 0, text: 'Born.' }],
    actionPoints: 3,
    mana: 6,
    manaMax: 6,
    mastery: { flame: { rank: 1, progress: 40 } },
    techniques: ['ember_spark'],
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
  },
  bloodline: { name: 'Vale', generation: 1, inheritedBonus: {}, ancestors: [] },
  meta: { endingsUnlocked: [], recentEvents: [], totalLives: 0 },
  pending: [],
  chains: [],
  seeds: [],
  world: { year: 0, events: [], deeds: [], flags: {}, festivalsSeen: {} },
  news: [],
}

describe('schemas', () => {
  it('bounds kingdom prices, standing modifiers, holdings and kingdom requirements', () => {
    const kingdom = makeContent().kingdoms[0]
    expect(KingdomSchema.safeParse(kingdom).success).toBe(true)
    expect(KingdomSchema.safeParse({ ...kingdom, priceMod: 1.31 }).success).toBe(false)
    expect(KingdomSchema.safeParse({ ...kingdom, standing: { ...kingdom.standing, kin: 3 } }).success).toBe(false)
    expect(PropertySchema.safeParse({
      id: 'room', name: 'Room', kingdom: 'verdane', price: 0, upkeep: 1, happiness: 1,
      rent: 1, upgrades: ['A', 'B', 'C'], text: '.',
    }).success).toBe(false)
    expect(BusinessSchema.safeParse({
      id: 'shop', name: 'Shop', job: 'merchant', startCost: 0, baseIncome: 1, text: '.',
    }).success).toBe(false)
    expect(RequiresSchema.safeParse({ inKingdom: ['verdane'], standingAtMost: -2, ownsProperty: true, minBusinessLevel: 3 }).success).toBe(true)
    expect(RequiresSchema.safeParse({ standingAtMost: -3 }).success).toBe(false)
  })
  it('parses a valid event', () => {
    expect(GameEventSchema.parse(event)).toEqual(event)
  })
  it('validates complete Arcane Paths and sanity/digestion effects', () => {
    const path = {
      id: 'test_path',
      name: 'Test Path',
      stat: 'mag',
      text: 'A test.',
      steps: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((step) => ({
        step,
        title: `Step ${step}`,
        role: 'Witness',
        roleTags: ['study', 'record'],
        ingredients: ['iron_ore'],
        ...(step === 5 ? { ritual: true } : {}),
      })),
    }
    expect(PathSchema.safeParse(path).success).toBe(true)
    expect(PathSchema.safeParse({ ...path, steps: path.steps.filter((step) => step.step !== 8) }).success).toBe(false)
    expect(PathSchema.safeParse({
      ...path,
      steps: path.steps.map((step) => step.step === 9 ? { ...step, step: 10 } : step),
    }).success).toBe(false)
    expect(EffectsSchema.safeParse({ sanity: -10, digestion: 15 }).success).toBe(true)
  })
  it('rejects a choice with both check and outcomes', () => {
    const bad = { label: 'x', check: { stat: 'str', dc: 1 }, success: { effects: {} }, outcomes: [{ chance: 1, effects: {} }] }
    expect(ChoiceSchema.safeParse(bad).success).toBe(false)
  })
  it('rejects a choice with neither check nor outcomes', () => {
    expect(ChoiceSchema.safeParse({ label: 'x' }).success).toBe(false)
  })
  it('rejects empty choices', () => {
    expect(GameEventSchema.safeParse({ ...event, choices: [] }).success).toBe(false)
  })
  it('rejects negative or non-finite weights and chances', () => {
    expect(GameEventSchema.safeParse({ ...event, weight: -1 }).success).toBe(false)
    expect(GameEventSchema.safeParse({ ...event, weight: Infinity }).success).toBe(false)
    const c = { label: 'x', outcomes: [{ chance: -0.1, effects: {} }] }
    expect(ChoiceSchema.safeParse(c).success).toBe(false)
    expect(RaceSchema.safeParse({ id: 'r', name: 'R', family: 'kin', lifespan: 80, raceLevels: 1, statMods: {}, weight: -2 }).success).toBe(false)
  })
  describe('people', () => {
    const withPerson = (p: Record<string, unknown>) => GameStateSchema.safeParse({ ...makeState(), life: { ...makeLife(), people: [{ ...makePerson(), ...p }] } })
    it('accepts a person and a dead person with diedAt', () => {
      expect(withPerson({}).success).toBe(true)
      expect(withPerson({ alive: false, diedAt: 40 }).success).toBe(true)
    })
    it('rejects bad affinity, power, role and bornAt', () => {
      expect(withPerson({ affinity: 101 }).success).toBe(false)
      expect(withPerson({ power: 151 }).success).toBe(false)
      expect(withPerson({ role: 'cousin' }).success).toBe(false)
      expect(withPerson({ bornAt: 1.5 }).success).toBe(false)
    })
    it('rejects an affinity effect for an unknown role', () => {
      expect(EffectsSchema.safeParse({ affinity: { role: 'cousin', delta: 5 } }).success).toBe(false)
      expect(EffectsSchema.safeParse({ affinity: { role: 'friend', delta: 5 }, addPerson: { role: 'rival' } }).success).toBe(true)
      expect(EffectsSchema.safeParse({ addPerson: { role: 'spouse' } }).success).toBe(false)
    })
  })

  it('round-trips a GameState through JSON', () => {
    expect(GameStateSchema.parse(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })

  describe('bounds', () => {
    const bad = (mut: (l: any) => void) => {
      const s: any = JSON.parse(JSON.stringify(state))
      mut(s.life)
      return GameStateSchema.safeParse(s).success
    }
    it('rejects out-of-range saved values', () => {
      expect(bad((l) => (l.stats.str = 101))).toBe(false)
      expect(bad((l) => (l.stats.kar = -101))).toBe(false)
      expect(bad((l) => (l.health = 101))).toBe(false)
      expect(bad((l) => (l.gold = -1))).toBe(false)
      expect(bad((l) => (l.jobs = [{ jobId: 'j', level: 16 }]))).toBe(false)
      expect(bad((l) => (l.standing.verdane = 101))).toBe(false)
      expect(bad((l) => (l.evolution.stage = 4))).toBe(false)
      expect(bad((l) => (l.sanity = 101))).toBe(false)
    })
    it('validates story content and story state bounds', () => {
      expect(ArcSchema.safeParse({
        id: 'thread', title: 'The Thread', kind: 'shared',
        trigger: { requires: {}, chance: 0.2 },
        beats: [{ event: 'thread_1', gap: [1, 3] }],
      }).success).toBe(true)
      expect(ArcSchema.safeParse({
        id: 'thread', title: 'The Thread', kind: 'shared',
        trigger: { requires: {}, chance: 0.2 }, beats: [],
      }).success).toBe(false)
      const base = makeState()
      expect(GameStateSchema.safeParse({
        ...base,
        life: {
          ...base.life,
          goddess: { favour: 51, boonUsed: false },
        },
      }).success).toBe(false)
      expect(GameStateSchema.safeParse({
        ...base,
        life: {
          ...base.life,
          memories: [{ id: 'm', age: 0, text: 'A memory.', tags: [], weight: 1 }],
          earth: { strength: 0.25, introduced: [] },
          goddess: { favour: -50, boonUsed: false },
        },
      }).success).toBe(true)
      expect(GameStateSchema.safeParse({
        ...base,
        life: {
          ...base.life,
          people: [{ ...makePerson(), debt: 0, regard: 101, traits: [], ambition: null, remembers: [] }],
        },
      }).success).toBe(false)
    })
    it('requires class for humanoids and forbids it for monsters', () => {
      expect(GameStateSchema.safeParse({ ...state, life: { ...state.life, class: undefined } }).success).toBe(false)
      expect(GameStateSchema.safeParse({
        ...state,
        life: { ...state.life, raceId: 'slime', class: 'commoner', standing: { verdane: -60 }, tribeRank: undefined },
      }).success).toBe(false)
      expect(GameStateSchema.safeParse({
        ...state,
        life: { ...state.life, raceId: 'goblin', class: undefined, standing: { verdane: -60 }, tribeRank: 1 },
      }).success).toBe(true)
    })
    it('rejects a level budget over 100', () => {
      expect(bad((l) => {
        l.raceLevels = 15
        l.jobs = [{ jobId: 'a', level: 15 }, { jobId: 'b', level: 15 }, { jobId: 'c', level: 15 }, { jobId: 'd', level: 15 }, { jobId: 'e', level: 15 }, { jobId: 'f', level: 11 }]
      })).toBe(false)
      expect(bad((l) => {
        l.raceLevels = 15
        l.jobs = [{ jobId: 'a', level: 15 }, { jobId: 'b', level: 15 }, { jobId: 'c', level: 15 }, { jobId: 'd', level: 15 }, { jobId: 'e', level: 15 }, { jobId: 'f', level: 10 }]
      })).toBe(true)
    })
    it('rejects ageRange min > max', () => {
      expect(GameEventSchema.safeParse({ ...event, ageRange: [10, 5] }).success).toBe(false)
    })
  })

  describe('v2 life fields', () => {
    const withLife = (patch: Partial<GameState['life']>) => ({ ...state, life: { ...state.life, ...patch } })
    it('parses a version 9 state', () => {
      expect(GameStateSchema.safeParse(state).success).toBe(true)
    })
    it('rejects mana above manaMax', () => {
      expect(GameStateSchema.safeParse(withLife({ mana: 7 })).success).toBe(false)
    })
    it('rejects 16 action points', () => {
      expect(GameStateSchema.safeParse(withLife({ actionPoints: 16 })).success).toBe(false)
    })
    it('rejects mastery rank 8', () => {
      expect(GameStateSchema.safeParse(withLife({ mastery: { flame: { rank: 8, progress: 0 } } })).success).toBe(false)
    })
    it('rejects version 1', () => {
      expect(GameStateSchema.safeParse({ ...state, version: 1 }).success).toBe(false)
    })
  })
  it('parses a choice with requires and manaCost', () => {
    const c = { label: 'Cast it', requires: { minMastery: { flame: 2 }, knowsTechnique: ['ember_spark'], minMana: 3 }, manaCost: 3, outcomes: [{ chance: 1, effects: { mana: -1, manaMax: 1 } }] }
    expect(ChoiceSchema.safeParse(c).success).toBe(true)
    expect(ChoiceSchema.safeParse({ ...c, manaCost: -1 }).success).toBe(false)
  })
})

describe('Plan 3 schemas', () => {
  const c = makeContent()
  it('accepts the guild, dungeon, quest and duelist fixtures', () => {
    for (const g of c.guilds) expect(GuildSchema.safeParse(g).success).toBe(true)
    for (const d of c.dungeons) expect(DungeonSchema.safeParse(d).success).toBe(true)
    for (const q of c.quests) expect(QuestTemplateSchema.safeParse(q).success).toBe(true)
    for (const d of c.duelists) expect(DuelistSchema.safeParse(d).success).toBe(true)
  })
  it('rejects a boss floor past the last floor', () => {
    const d = { ...c.dungeons[0], bosses: { '11': 'Too Deep' } }
    expect(DungeonSchema.safeParse(d).success).toBe(false)
  })
  it('validates slot-specific item data and boss floors', () => {
    const weapon = { id: 'sword', name: 'Iron Sword', slot: 'weapon', text: 'Plain.', price: 26, shop: true, weaponType: 'sword', material: 'iron', grade: 'common', stat: 'str', power: 4 }
    const armor = { id: 'shirt', name: 'Iron Shirt', slot: 'armor', text: 'Sturdy.', price: 20, shop: true, guard: 3 }
    const potion = { id: 'draught', name: 'Draught', slot: 'consumable', text: 'Restores health.', price: 20, shop: true, use: { health: 30 } }
    expect(ItemSchema.safeParse(weapon).success).toBe(true)
    expect(ItemSchema.safeParse({ ...weapon, weaponType: undefined }).success).toBe(false)
    expect(ItemSchema.safeParse({ ...armor, guard: undefined }).success).toBe(false)
    expect(ItemSchema.safeParse({ ...potion, use: { str: 5 } }).success).toBe(false)
    expect(ItemSchema.safeParse({ ...weapon, minRank: 'Z' }).success).toBe(false)
    expect(BossSchema.safeParse({ id: 'boss', dungeon: 'test_cave', floor: 0, name: 'Boss', text: 'A foe.', power: 70, gold: 100, trick: { label: 'Outwit it', stat: 'luk', dc: 40 } }).success).toBe(false)
  })
  it('rejects an unknown guild rank', () => {
    const life = makeLife({ guild: { guildId: 'adventurers', rank: 'Z' as 'F', reputation: 0 } })
    expect(GameStateSchema.safeParse({ ...state, life }).success).toBe(false)
  })
  it('accepts a life with a guild and a dive', () => {
    const life = makeLife({
      guild: { guildId: 'adventurers', rank: 'S+', reputation: 10 },
      questBoard: [{ templateId: 'rats', rank: 'F' }],
      deepestFloor: { test_cave: 3 },
      dive: { dungeonId: 'test_cave', floor: 3, loot: 30, xp: 45, items: [] },
    })
    expect(GameStateSchema.safeParse({ ...state, life }).success).toBe(true)
  })
})

describe('fight choices', () => {
  const effects = { effects: {} }
  it('accepts a fight with its two results', () => {
    expect(ChoiceSchema.safeParse({ label: 'Fight', fight: { power: 600 }, success: effects, failure: effects }).success).toBe(true)
  })
  it('rejects a fight mixed with a check or outcomes, or missing a result', () => {
    const fight = { label: 'Fight', fight: { power: 600 }, success: effects, failure: effects }
    expect(ChoiceSchema.safeParse({ ...fight, check: { stat: 'str', dc: 10 } }).success).toBe(false)
    expect(ChoiceSchema.safeParse({ ...fight, outcomes: [{ chance: 1, effects: {} }] }).success).toBe(false)
    expect(ChoiceSchema.safeParse({ label: 'Fight', fight: { power: 600 }, success: effects }).success).toBe(false)
  })
})
