import { z } from 'zod'

export const StatKeySchema = z.enum(['str', 'mag', 'cha', 'luk', 'kar'])
export type StatKey = z.infer<typeof StatKeySchema>

export const FamilyTierSchema = z.enum(['peasant', 'merchant', 'noble', 'royal'])
export type FamilyTier = z.infer<typeof FamilyTierSchema>

export const RaceFamilySchema = z.enum(['kin', 'beastblood', 'monstrous'])
export type RaceFamily = z.infer<typeof RaceFamilySchema>

export const RankSchema = z.enum(['F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+'])
export type Rank = z.infer<typeof RankSchema>

export const SkillTierSchema = z.enum(['common', 'extra', 'unique', 'sovereign'])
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

export const CheckSchema = z.object({
  stat: StatKeySchema,
  dc: z.number(),
  bonus: z.number().optional(),
})
export type Check = z.infer<typeof CheckSchema>

export const RequiresSchema = z.object({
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
  minGuildRank: RankSchema.optional(),
  /** Dungeon id → minimum deepest floor cleared. */
  minFloor: z.record(z.string(), z.number().int().min(0)).optional(),
  /** A living person of every listed role. */
  hasRole: z.array(RoleSchema).optional(),
  /** At least this many living children. */
  minChildren: z.number().int().min(0).optional(),
  /** At least this many living people with affinity >= 60. */
  minBonds: z.number().int().min(0).optional(),
  minGold: z.number().finite().min(0).optional(),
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
  maxStep: z.number().int().min(5).max(9).optional(),
  minSanity: z.number().finite().min(0).max(100).optional(),
  maxSanity: z.number().finite().min(0).max(100).optional(),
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
  chainEvent: z.object({ id: z.string(), inYears: z.number() }).optional(),
  death: z.object({ cause: z.string() }).optional(),
  unlockEnding: z.string().optional(),
  addPerson: z.object({ role: z.enum(['friend', 'rival', 'lover']) }).optional(),
  /** Added to the affinity of every living person of this role. */
  affinity: z.object({ role: RoleSchema, delta: z.number().finite() }).optional(),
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
    manaCost: nonNegative.optional(),
    check: CheckSchema.optional(),
    success: ResultSchema.optional(),
    failure: ResultSchema.optional(),
    outcomes: z.array(OutcomeSchema).optional(),
  })
  .refine(
    (c) =>
      c.check !== undefined
        ? c.outcomes === undefined
        : c.outcomes !== undefined && c.success === undefined && c.failure === undefined,
    { message: 'a choice needs exactly one of check (with success/failure) or outcomes' },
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
  step: z.number().int().min(5).max(9),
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
  steps: z.array(PathStepSchema).length(5).superRefine((steps, ctx) => {
    const numbers = steps.map((step) => step.step)
    if ([5, 6, 7, 8, 9].some((step) => numbers.filter((value) => value === step).length !== 1)) {
      ctx.addIssue({ code: 'custom', message: 'path must contain steps 9 through 5 exactly once' })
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
  kingdoms: z.array(z.string()),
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
    goldPerFloor: nonNegative,
    /** Floor number (as a string key) → boss name. */
    bosses: z.record(z.string(), z.string()),
    loot: z.array(z.string()),
  })
  .refine(
    (d) => Object.keys(d.bosses).every((k) => /^\d+$/.test(k) && Number(k) >= 1 && Number(k) <= d.floors),
    { message: 'boss floors must be whole numbers within 1..floors' },
  )
export type Dungeon = z.infer<typeof DungeonSchema>

const ItemBaseSchema = z.object({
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
  guard: z.number().int().min(1).max(10).optional(),
  bonus: z.object({ stat: StatKeySchema, amount: z.number().int().min(1).max(10) }).optional(),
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
    weapon: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank', 'weaponType', 'material', 'grade', 'stat', 'power'],
    armor: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank', 'guard'],
    accessory: ['id', 'name', 'slot', 'text', 'price', 'shop', 'minRank', 'bonus'],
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
    if (item.power !== materialPower + gradeBonus) ctx.addIssue({ code: 'custom', path: ['power'], message: 'weapon power must match material and grade' })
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
  dungeons: Dungeon[]
  quests: QuestTemplate[]
  duelists: Duelist[]
  items: Item[]
  bosses: Boss[]
  racePaths: RacePath[]
  evolutions: Evolution[]
  paths: Path[]
}
