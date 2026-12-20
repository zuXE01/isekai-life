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
  familyTier: z.array(FamilyTierSchema).optional(),
  hasSkill: z.array(z.string()).optional(),
  cheatSkill: z.array(z.string()).optional(),
  /** School id → minimum mastery rank (a missing school counts as rank 0). */
  minMastery: z.record(z.string(), z.number().int().min(0).max(7)).optional(),
  knowsTechnique: z.array(z.string()).optional(),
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
})
export type Job = z.infer<typeof JobSchema>

export const SkillSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: SkillTierSchema,
  text: z.string(),
  cheat: z.boolean(),
  rarity: z.enum(['common', 'rare', 'epic', 'legendary']).optional(),
})
export type Skill = z.infer<typeof SkillSchema>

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
  })
  .refine(
    (d) => Object.keys(d.bosses).every((k) => /^\d+$/.test(k) && Number(k) >= 1 && Number(k) <= d.floors),
    { message: 'boss floors must be whole numbers within 1..floors' },
  )
export type Dungeon = z.infer<typeof DungeonSchema>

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
}
