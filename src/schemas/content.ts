import { z } from 'zod'

export const StatKeySchema = z.enum(['str', 'mag', 'cha', 'luk', 'kar'])
export type StatKey = z.infer<typeof StatKeySchema>

export const FamilyTierSchema = z.enum(['peasant', 'merchant', 'noble', 'royal'])
export type FamilyTier = z.infer<typeof FamilyTierSchema>

export const RaceFamilySchema = z.enum(['kin', 'beastblood', 'monstrous'])
export type RaceFamily = z.infer<typeof RaceFamilySchema>

export const SkillTierSchema = z.enum(['common', 'extra', 'unique', 'sovereign'])
export type SkillTier = z.infer<typeof SkillTierSchema>

/** Finite number >= 0, for weights and chances. */
const nonNegative = z.number().finite().min(0)

const StatNumbers = z.partialRecord(StatKeySchema, z.number())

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
  flag: z.record(z.string(), z.union([z.boolean(), z.number()])).optional(),
  addSkill: z.string().optional(),
  chainEvent: z.object({ id: z.string(), inYears: z.number() }).optional(),
  death: z.object({ cause: z.string() }).optional(),
  unlockEnding: z.string().optional(),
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
})
export type NameLists = z.infer<typeof NameListsSchema>

/** Parsed content bundle. Plain TS type (holds a Map), not a Zod schema. */
export type Content = {
  events: GameEvent[]
  eventsById: Map<string, GameEvent>
  races: Race[]
  jobs: Job[]
  skills: Skill[]
  endings: Ending[]
  names: NameLists
}
