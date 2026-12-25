import { z } from 'zod'

export const StatKeySchema = z.enum(['str', 'mag', 'cha', 'luk', 'kar'])
export type StatKey = z.infer<typeof StatKeySchema>

export const FamilyTierSchema = z.enum(['peasant', 'merchant', 'noble', 'royal'])
export type FamilyTier = z.infer<typeof FamilyTierSchema>

export const RaceFamilySchema = z.enum(['kin', 'beastblood', 'monstrous'])
export type RaceFamily = z.infer<typeof RaceFamilySchema>

export const RankSchema = z.enum(['F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+'])
export type Rank = z.infer<typeof RankSchema>

export const ABILITY_TIERS = [
  'common', 'uncommon', 'rare', 'epic', 'legendary',
  'mythical', 'unique', 'sovereign', 'divine', 'transcendent',
] as const
export const SkillTierSchema = z.enum(ABILITY_TIERS)
export type SkillTier = z.infer<typeof SkillTierSchema>

export const SlotSchema = z.enum(['weapon', 'armor', 'accessory', 'consumable', 'material', 'vial'])
export type Slot = z.infer<typeof SlotSchema>
export const WeaponTypeSchema = z.enum(['sword', 'greatsword', 'dagger', 'spear', 'axe', 'hammer', 'bow', 'crossbow', 'staff', 'wand', 'grimoire', 'gauntlets', 'scythe', 'whip'])
export const MaterialSchema = z.enum(['iron', 'steel', 'silversteel', 'starmetal', 'dragonbone', 'aetherite'])
export const GradeSchema = z.enum(['common', 'fine', 'rare', 'heroic'])

/** Finite number >= 0, for weights and chances. */
const nonNegative = z.number().finite().min(0)

const StatNumbers = z.partialRecord(StatKeySchema, z.number())

export const RoleSchema = z.enum(['parent', 'sibling', 'friend', 'rival', 'lover', 'spouse', 'child'])
export type Role = z.infer<typeof RoleSchema>
export const SeasonSchema = z.enum(['spring', 'summer', 'autumn', 'winter'])
export const CardKindSchema = z.enum(['card', 'letter', 'rumour', 'diary', 'dream'])

const BranchValueSchema = z.union([z.string(), z.number(), z.boolean()])

export const CheckSchema = z.object({
  stat: StatKeySchema,
  dc: z.number(),
  bonus: z.number().optional(),
})
export type Check = z.infer<typeof CheckSchema>

export const RequiresSchema = z.object({
  minAge: z.number().optional(),
  minStat: StatNumbers.optional(),
  maxStat: StatNumbers.optional(),
  race: z.array(z.string()).optional(),
  raceFamily: z.array(RaceFamilySchema).optional(),
  job: z.array(z.string()).optional(),
  noJob: z.boolean().optional(),
  flag: z.array(z.string()).optional(),
  notFlag: z.array(z.string()).optional(),
  hasSkill: z.array(z.string()).optional(),
  cheatSkill: z.array(z.string()).optional(),
  /** School id → minimum mastery rank (a missing school counts as rank 0). */
  minMastery: z.record(z.string(), z.number().int().min(0).max(7)).optional(),
  knowsTechnique: z.array(z.string()).optional(),
  minJobLevel: z.record(z.string(), z.number().int().min(0)).optional(),
  minMana: z.number().finite().min(0).optional(),
  inGuild: z.array(z.string()).optional(),
  noGuild: z.literal(true).optional(),
  minBossKills: z.number().int().positive().optional(),
  adultChild: z.boolean().optional(),
  minGuildRank: RankSchema.optional(),
  /** Dungeon id → minimum deepest floor cleared. */
  minFloor: z.record(z.string(), z.number().int().min(0)).optional(),
  /** A living person of every listed role. */
  hasRole: z.array(RoleSchema).optional(),
  /** A living person of any listed role. */
  anyRole: z.array(RoleSchema).optional(),
  /** At least this many living children. */
  minChildren: z.number().int().min(0).optional(),
  /** At least this many living people with affinity >= 60. */
  minBonds: z.number().int().min(0).optional(),
  minGold: z.number().finite().min(0).optional(),
  /** At least this many lost hours set free in this world. */
  minHours: z.number().int().positive().optional(),
  minClass: z.enum(['commoner', 'merchant', 'noble', 'royal']).optional(),
  maxClass: z.enum(['commoner', 'merchant', 'noble', 'royal']).optional(),
  hasClass: z.boolean().optional(),
  minStanding: z.number().int().min(-100).max(100).optional(),
  maxStanding: z.number().int().min(-100).max(100).optional(),
  awakened: z.boolean().optional(),
  knowsSchool: z.string().optional(),
  minTribeRank: z.number().int().min(0).max(5).optional(),
  evolutionStage: z.number().int().min(0).max(3).optional(),
  form: z.array(z.string()).optional(),
  onPath: z.array(z.string()).optional(),
  /** Pathway that must still be available: none taken yet, or this one. */
  pathOpen: z.string().optional(),
  maxStep: z.number().int().min(0).max(9).optional(),
  minSanity: z.number().finite().min(0).max(100).optional(),
  maxSanity: z.number().finite().min(0).max(100).optional(),
  inKingdom: z.array(z.string()).optional(),
  standingAtMost: z.number().int().min(-2).max(2).optional(),
  standingAtLeast: z.number().int().min(-2).max(2).optional(),
  ownsProperty: z.boolean().optional(),
  minBusinessLevel: z.number().int().min(1).max(5).optional(),
  memory: z.array(z.string()).optional(),
  arcBranch: z.object({ id: z.string(), key: z.string(), value: BranchValueSchema }).optional(),
  arcActive: z.string().optional(),
  personTrait: z.object({ role: RoleSchema.optional(), trait: z.string() }).optional(),
  personRemembers: z.string().optional(),
  secretEnemy: z.boolean().optional(),
  worldEvent: z.string().optional(),
  worldFlag: z.array(z.string()).optional(),
  notWorldFlag: z.array(z.string()).optional(),
  season: SeasonSchema.optional(),
  minFavour: z.number().int().min(-50).max(50).optional(),
  maxFavour: z.number().int().min(-50).max(50).optional(),
  earthStrength: z.number().finite().min(0).max(1).optional(),
  earthStrengthMax: z.number().finite().min(0).max(1).optional(),
  secret: z.string().optional(),
  dreamOf: z.string().optional(),
  minMemoryCount: z.number().int().min(0).optional(),
  hasLivingPerson: z.boolean().optional(),
  /** A grown lover, and nobody married to you yet. */
  canWed: z.literal(true).optional(),
  /** A deed with this id, done in this very life. */
  ownDeed: z.string().optional(),
  mysteryChapter: z.number().int().min(0).optional(),
  /** This lantern chapter or any later one. */
  minMysteryChapter: z.number().int().min(0).optional(),
  minIdeas: z.number().int().min(0).optional(),
  /** At least one free bag slot. */
  inventorySpace: z.boolean().optional(),
  minHealth: z.number().finite().min(0).max(100).optional(),
  maxHealth: z.number().finite().min(0).max(100).optional(),
})
export type Requires = z.infer<typeof RequiresSchema>

export const EffectsSchema = z.object({
  str: z.number().optional(),
  mag: z.number().optional(),
  cha: z.number().optional(),
  luk: z.number().optional(),
  kar: z.number().optional(),
  health: z.number().optional(),
  happiness: z.number().optional(),
  gold: z.number().optional(),
  xp: z.number().optional(),
  mana: z.number().optional(),
  manaMax: z.number().int().optional(),
  reputation: z.number().optional(),
  flag: z.record(z.string(), z.union([z.boolean(), z.number()])).optional(),
  addSkill: z.string().optional(),
  gainItem: z.string().optional(),
  /** Years taken off the end of a life that can grow old. */
  yearsLost: z.number().int().positive().optional(),
  /** What yearsLost costs someone who cannot grow old. Never fatal. */
  agelessHealth: z.number().int().positive().optional(),
  /** The closest friend, or else a sibling, was never born. */
  unwrite: z.literal(true).optional(),
  /** They were after all. */
  rewrite: z.literal(true).optional(),
  /** Frees every sold hour, and this many more. */
  releaseHours: z.number().int().positive().optional(),
  chainEvent: z.object({ id: z.string(), inYears: z.number() }).optional(),
  death: z.object({ cause: z.string() }).optional(),
  unlockEnding: z.string().optional(),
  addPerson: z.object({ role: z.enum(['friend', 'rival', 'lover']) }).optional(),
  divorce: z.boolean().optional(),
  /** The closest grown lover becomes the spouse. */
  marry: z.literal(true).optional(),
  adopt: z.boolean().optional(),
  expel: z.boolean().optional(),
  /** Default to the person named on the card. */
  affinity: z.object({ role: RoleSchema, who: z.enum(['top', 'all']).optional(), delta: z.number().finite() }).optional(),
  classShift: z.union([z.literal(1), z.literal(-1)]).optional(),
  standing: z.number().int().optional(),
  awaken: z.boolean().optional(),
  learnSchool: z.string().optional(),
  learnTechnique: z.string().optional(),
  unmask: z.boolean().optional(),
  tribeRank: z.number().int().optional(),
  evolve: z.string().optional(),
  assignCalling: z.boolean().optional(),
  sanity: z.number().finite().optional(),
  digestion: z.number().finite().optional(),
  remember: z.object({
    id: z.string().min(1), text: z.string(), tags: z.array(z.string()), weight: z.number().int().min(1).max(3),
  }).optional(),
  arc: z.object({
    start: z.string().optional(),
    advance: z.string().optional(),
    branch: z.string().optional(),
    key: z.string().optional(),
    value: BranchValueSchema.optional(),
    end: z.string().optional(),
    outcome: z.string().optional(),
  }).refine((arc) => [arc.start, arc.advance, arc.branch, arc.end].filter((value) => value !== undefined).length >= 1, {
    message: 'arc effect needs a start, advance, branch, or end operation',
  }).optional(),
  seed: z.object({
    id: z.string().min(1), event: z.string().min(1), inYears: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
    carry: z.enum(['life', 'bloodline']),
  }).refine((seed) => seed.inYears[0] <= seed.inYears[1], { message: 'seed window minimum must be <= maximum' }).optional(),
  deed: z.object({ id: z.string().min(1), text: z.string(), flags: z.array(z.string()).default([]),
    /** World flags this undoes. */
    clears: z.array(z.string()).optional() }).optional(),
  harm: z.object({
    who: z.union([RoleSchema, z.literal('top'), z.string()]),
    affinity: z.number().optional(), regard: z.number().optional(), health: z.number().optional(),
    death: z.boolean().optional(), text: z.string(),
  }).optional(),
  revealSecret: z.boolean().optional(),
  favour: z.number().int().min(-50).max(50).optional(),
  introduceIdea: z.string().optional(),
  forget: z.string().optional(),
  classSet: z.enum(['commoner', 'merchant', 'noble', 'royal']).optional(),
})
export type Effects = z.infer<typeof EffectsSchema>

export const OutcomeSchema = z.object({
  chance: nonNegative,
  effects: EffectsSchema,
  log: z.string().optional(),
})
export type Outcome = z.infer<typeof OutcomeSchema>

const ResultSchema = z.object({ effects: EffectsSchema, log: z.string().optional() })

export const ChoiceSchema = z
  .object({
    id: z.string().min(1).optional(),
    label: z.string(),
    requires: RequiresSchema.optional(),
    /** Shown instead of the usual reason when the choice is locked. */
    locked: z.string().optional(),
    manaCost: nonNegative.optional(),
    check: CheckSchema.optional(),
    /** A fight to the finish against this power, scored like a boss. */
    fight: z.object({ power: z.number(), cause: z.string().optional() }).optional(),
    success: ResultSchema.optional(),
    failure: ResultSchema.optional(),
    outcomes: z.array(OutcomeSchema).optional(),
  })
  .refine(
    (c) =>
      c.fight !== undefined
        ? c.check === undefined && c.outcomes === undefined && c.success !== undefined && c.failure !== undefined
        : c.check !== undefined
        ? c.outcomes === undefined
        : c.outcomes !== undefined && c.success === undefined && c.failure === undefined,
    { message: 'a choice needs exactly one of check or fight (with success/failure) or outcomes' },
  )
export type Choice = z.infer<typeof ChoiceSchema>

export const GameEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  ageRange: z.tuple([z.number(), z.number()]).refine(([a, b]) => a <= b, { message: 'ageRange min must be <= max' }),
  weight: nonNegative,
  once: z.boolean().optional(),
  cooldown: z.number().optional(),
  chainOnly: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  kind: CardKindSchema.optional(),
  speaker: z.string().optional(),
  requires: RequiresSchema.optional(),
  choices: z.array(ChoiceSchema).min(1),
})
export type GameEvent = z.infer<typeof GameEventSchema>

export const RaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  family: RaceFamilySchema,
  lifespan: z.number(),
  raceLevels: z.number(),
  statMods: StatNumbers,
  weight: nonNegative,
})
export type Race = z.infer<typeof RaceSchema>

export const JobSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: z.enum(['base', 'advanced', 'apex']),
  maxLevel: z.union([z.literal(15), z.literal(10), z.literal(5)]),
  text: z.string().optional(),
  /** Only reachable by evolving a permanent class. */
  vocation: z.boolean().optional(),
  primary: StatKeySchema,
  kind: z.enum(['combat', 'life']),
  requires: RequiresSchema.optional(),
  awakenable: z.boolean(),
  /** Caster jobs raise the highest spell circle a magic school allows. */
  caster: z.boolean().optional(),
  minStats: StatNumbers,
})
export type Job = z.infer<typeof JobSchema>

export const SkillSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: SkillTierSchema,
  text: z.string(),
  cheat: z.boolean(),
  rarity: z.enum(['common', 'rare', 'epic', 'legendary']).optional(),
  magicGift: z.boolean().optional(),
  evolvesTo: z.string().optional(),
})
export type Skill = z.infer<typeof SkillSchema>

export const PathStepSchema = z.object({
  step: z.number().int().min(0).max(9),
  title: z.string(),
  role: z.string(),
  roleTags: z.array(z.string()).min(2).max(3),
  ingredients: z.array(z.string()).min(1).max(3),
  ritual: z.boolean().optional(),
})
export type PathStep = z.infer<typeof PathStepSchema>

export const PathSchema = z.object({
  id: z.string(),
  name: z.string(),
  stat: StatKeySchema,
  text: z.string(),
  steps: z.array(PathStepSchema).length(10).superRefine((steps, ctx) => {
    const numbers = steps.map((step) => step.step)
    if ([0,1,2,3,4,5, 6, 7, 8, 9].some((step) => numbers.filter((value) => value === step).length !== 1)) {
      ctx.addIssue({ code: 'custom', message: 'path must contain steps 9 through 0 exactly once' })
    }
    if (steps.filter((step) => step.ritual).length !== 1 || !steps.some((step) => step.step === 5 && step.ritual)) {
      ctx.addIssue({ code: 'custom', message: 'only step 5 is a ritual step' })
    }
  }),
})
export type Path = z.infer<typeof PathSchema>

export const RacePathSchema = z.object({
  raceId: z.string(),
  rebirthLine: z.string(),
  birthFamily: z.enum(['family', 'tribe', 'none']),
  youth: z.enum(['school', 'tutoring', 'apprentice', 'trials', 'raids', 'feeding']),
  callings: z.array(z.string()),
  stirText: z.string(),
})
export type RacePath = z.infer<typeof RacePathSchema>

export const KingdomSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  text: z.string(),
  travelCost: z.number().int().min(0),
  priceMod: z.number().finite().min(0.8).max(1.3),
  standing: z.object({
    kin: z.number().int().min(-2).max(2),
    beastblood: z.number().int().min(-2).max(2),
    monstrous: z.number().int().min(-2).max(2),
  }),
  festivals: z.array(z.object({
    id: z.string().min(1), name: z.string().min(1), season: SeasonSchema, cards: z.array(z.string().min(1)).min(1),
  })).max(2).optional(),
})
export type Kingdom = z.infer<typeof KingdomSchema>

export const PropertySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kingdom: z.string().min(1),
  price: z.number().int().positive(),
  upkeep: z.number().int().min(0),
  happiness: z.number().int(),
  rent: z.number().int().min(0),
  upgrades: z.array(z.string().min(1)).length(3),
  text: z.string(),
  minClass: z.enum(['commoner', 'merchant', 'noble', 'royal']).optional(),
})
export type Property = z.infer<typeof PropertySchema>

export const BusinessSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  job: z.string().min(1),
  startCost: z.number().int().positive(),
  baseIncome: z.number().int().min(0),
  text: z.string(),
})
export type Business = z.infer<typeof BusinessSchema>

export const ArcSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  kind: z.enum(['shared', 'race', 'mystery', 'villain']),
  raceId: z.string().optional(),
  trigger: z.object({ requires: RequiresSchema, chance: nonNegative.max(1) }),
  beats: z.array(z.object({ event: z.string().min(1), gap: z.tuple([z.number().int().min(0), z.number().int().min(0)]) }))
    .min(1).superRefine((beats, ctx) => {
      beats.forEach((beat, index) => {
        if (beat.gap[0] > beat.gap[1]) ctx.addIssue({ code: 'custom', path: [index, 'gap'], message: 'gap minimum must be <= maximum' })
      })
    }),
  maxActive: z.number().int().positive().optional(),
})
export type ArcDefinition = z.infer<typeof ArcSchema>

export const WorldEventSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kingdoms: z.enum(['one', 'two', 'all']),
  chance: nonNegative.max(1),
  duration: z.tuple([z.number().int().positive(), z.number().int().positive()]),
  priceMod: z.number().finite().positive().optional(),
  dangerMod: z.number().finite().positive().optional(),
  startNews: z.string(),
  endNews: z.string(),
})
export type WorldEventDefinition = z.infer<typeof WorldEventSchema>

export const EarthIdeaSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  steps: z.array(z.string().min(1)).min(2).max(3),
  reward: z.string(),
  risk: z.string(),
})
export type EarthIdea = z.infer<typeof EarthIdeaSchema>
export const SecretSchema = z.object({
  id: z.string().min(1), name: z.string().min(1), revealArc: z.string().min(1),
  revealText: z.string(), effects: EffectsSchema.optional(),
})
export type SecretDefinition = z.infer<typeof SecretSchema>
export const AmbitionsSchema = z.array(z.object({
  kind: z.string().min(1), success: z.array(z.string()).min(1), failure: z.array(z.string()).min(1),
}))
export const EpitaphTemplatesSchema = z.object({
  openers: z.record(z.string(), z.array(z.string()).min(1)),
  memory: z.array(z.string()).min(1),
  arc: z.array(z.string()).min(1),
  closers: z.record(z.string(), z.array(z.string()).min(1)),
  fallback: z.array(z.string()).min(1),
})
export const SeasonsSchema = z.object({
  spring: z.array(z.string()).min(1),
  summer: z.array(z.string()).min(1),
  autumn: z.array(z.string()).min(1),
  winter: z.array(z.string()).min(1),
})

export const EvolutionSchema = z.object({
  id: z.string(),
  raceId: z.string(),
  stage: z.number().int().min(1).max(3),
  name: z.string(),
  text: z.string(),
  minLevel: z.number().int().min(0).max(100),
  minStats: StatNumbers.optional(),
  requiresFlags: z.array(z.string()).optional(),
  raceLevels: z.number().int().min(0),
  statMods: StatNumbers,
  skill: z.string(),
  guise: z.boolean().optional(),
  lifespanMult: z.number().positive().optional(),
})
export type Evolution = z.infer<typeof EvolutionSchema>

export const EndingSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  priority: z.number(),
  requires: RequiresSchema.extend({
    minAge: z.number().optional(),
    maxAge: z.number().optional(),
    deathCause: z.array(z.string()).optional(),
  }).optional(),
})
export type Ending = z.infer<typeof EndingSchema>

export const NameListsSchema = z.object({
  given: z.object({ m: z.array(z.string()), f: z.array(z.string()) }),
  earthDeaths: z.array(z.object({ id: z.string(), text: z.string(), flag: z.string() })),
  surnames: z.array(z.string()),
  soulNames: z.array(z.string()),
})
export type NameLists = z.infer<typeof NameListsSchema>

export const SchoolKindSchema = z.enum(['magic', 'martial'])
export type SchoolKind = z.infer<typeof SchoolKindSchema>

export const SchoolSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: SchoolKindSchema,
  stat: StatKeySchema,
  maxRank: z.number().int().min(1).max(7),
  /** Mastery titles; index 0 is rank 1. */
  titles: z.array(z.string()).length(7),
  /** Martial matchup: the school id this school beats in a duel. */
  beats: z.string().optional(),
  text: z.string(),
})
export type School = z.infer<typeof SchoolSchema>

export const TechniqueSchema = z.object({
  tier: SkillTierSchema,
  id: z.string(),
  name: z.string(),
  school: z.string(),
  circle: z.number().int().min(1).max(7),
  manaCost: nonNegative,
  text: z.string(),
})
export type Technique = z.infer<typeof TechniqueSchema>

export const GuildSchema = z.object({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  stat: StatKeySchema,
  requires: RequiresSchema.optional(),
})
export type Guild = z.infer<typeof GuildSchema>

export const DungeonSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    text: z.string(),
    minRank: RankSchema,
    floors: z.number().int().min(1),
    dangerPerFloor: z.number().finite().positive(),
    /** Danger before the first floor adds any. */
    baseDanger: nonNegative.optional(),
    /** Floors below this one pay no more than it does. */
    rewardFloor: z.number().int().positive().optional(),
    goldPerFloor: nonNegative,
    /** Floor number (as a string key) → boss name. */
    bosses: z.record(z.string(), z.string()),
    loot: z.array(z.string()),
    kingdom: z.string().min(1),
  })
  .refine(
    (d) => Object.keys(d.bosses).every((k) => /^\d+$/.test(k) && Number(k) >= 1 && Number(k) <= d.floors),
    { message: 'boss floors must be whole numbers within 1..floors' },
  )
export type Dungeon = z.infer<typeof DungeonSchema>

export const WeaponRankSchema = z.enum(['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'World'])
export function rankPower(rank?: z.infer<typeof WeaponRankSchema>) {
  switch (rank) {
    case 'SS': return 7
    case 'SSS': return 14
    case 'SSS+': return 21
    case 'World': return 30
    default: return 0
  }
}

const ItemBaseSchema = z.object({
  gearRank: WeaponRankSchema.optional(),
  secondary: z.object({ stat: StatKeySchema, amount: z.number().int().min(1).max(6) }).optional(),
  weaponRank: WeaponRankSchema.optional(),
  scaling: z.number().int().min(1).max(100).optional(),
  id: z.string().min(1),
  name: z.string().min(1),
  slot: SlotSchema,
  text: z.string(),
  price: z.number().int().positive(),
  shop: z.boolean(),
  minRank: RankSchema.optional(),
  weaponType: WeaponTypeSchema.optional(),
  material: MaterialSchema.optional(),
  grade: GradeSchema.optional(),
  stat: StatKeySchema.optional(),
  power: z.number().int().positive().optional(),
  guard: z.number().int().min(1).max(12).optional(),
  bonus: z.object({ stat: StatKeySchema, amount: z.number().int().min(1).max(16) }).optional(),
  use: z.object({
    health: z.number().finite().optional(),
    mana: z.number().finite().optional(),
    happiness: z.number().finite().optional(),
  }).strict().optional(),
})

export const ItemSchema = ItemBaseSchema.superRefine((item, ctx) => {
  const requireFields: Record<Slot, (keyof typeof item)[]> = {
    weapon: ['weaponType', 'material', 'grade', 'stat', 'power'],
    armor: ['guard'],
    accessory: ['bonus'],
    consumable: ['use'],
    material: [],
    vial: [],
  }
  for (const field of requireFields[item.slot]) {
    if (item[field] === undefined) ctx.addIssue({ code: 'custom', path: [field], message: `${item.slot} requires ${field}` })
  }
  const allowed: Record<Slot, (keyof typeof item)[]> = {
    weapon: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank', 'weaponType', 'material', 'grade', 'stat', 'power', 'weaponRank', 'scaling'],
    armor: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank', 'guard', 'gearRank', 'bonus', 'secondary'],
    accessory: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank', 'bonus', 'gearRank', 'secondary'],
    consumable: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank', 'use'],
    material: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank'],
    vial: ['id', 'name', 'slot', 'text', 'price', 'shop'],
  }
  for (const field of Object.keys(item) as (keyof typeof item)[]) {
    if (!allowed[item.slot].includes(field)) ctx.addIssue({ code: 'custom', path: [field], message: `${field} is not valid for ${item.slot}` })
  }
  if (item.slot === 'weapon' && item.material && item.grade && item.power !== undefined) {
    const materialPower = [4, 8, 12, 18, 26, 36][MaterialSchema.options.indexOf(item.material)]
    const gradeBonus = [0, 3, 7, 12][GradeSchema.options.indexOf(item.grade)]
    if (item.power !== materialPower + gradeBonus + rankPower(item.weaponRank)) ctx.addIssue({ code: 'custom', path: ['power'], message: 'weapon power must match material, grade and rank' })
  }
})
export type Item = z.infer<typeof ItemSchema>

export const BossSchema = z.object({
  id: z.string().min(1),
  dungeon: z.string().min(1),
  floor: z.number().int().positive(),
  name: z.string().min(1),
  text: z.string(),
  power: z.number().finite().nonnegative(),
  gold: z.number().int().nonnegative(),
  item: z.string().optional(),
  trick: z.object({ label: z.string().min(1), stat: StatKeySchema, dc: z.number().finite() }),
})
export type Boss = z.infer<typeof BossSchema>

export const QuestTemplateSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  stat: StatKeySchema,
  guilds: z.array(z.string()).min(1),
})
export type QuestTemplate = z.infer<typeof QuestTemplateSchema>

export const DuelistSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  rank: RankSchema,
  school: z.string().optional(),
  power: z.number().finite(),
  purse: nonNegative,
  rep: z.number().int().min(0),
  text: z.string(),
})
export type Duelist = z.infer<typeof DuelistSchema>

/** Parsed content bundle. Plain TS type (holds a Map), not a Zod schema. */
export type Content = {
  events: GameEvent[]
  eventsById: Map<string, GameEvent>
  races: Race[]
  jobs: Job[]
  skills: Skill[]
  endings: Ending[]
  names: NameLists
  schools: School[]
  techniques: Technique[]
  guilds: Guild[]
  regions: import('../content/bestiary').Region[]
  dungeons: Dungeon[]
  quests: QuestTemplate[]
  duelists: Duelist[]
  items: Item[]
  bosses: Boss[]
  racePaths: RacePath[]
  evolutions: Evolution[]
  paths: Path[]
  kingdoms: Kingdom[]
  properties: Property[]
  businesses: Business[]
  arcs: ArcDefinition[]
  worldEvents: WorldEventDefinition[]
  earthIdeas: EarthIdea[]
  secrets: SecretDefinition[]
  ambitions: z.infer<typeof AmbitionsSchema>
  epitaphs: z.infer<typeof EpitaphTemplatesSchema>
  seasons: z.infer<typeof SeasonsSchema>
}
