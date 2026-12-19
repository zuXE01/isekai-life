import { z } from 'zod'
import { FamilyTierSchema, SkillTierSchema, StatKeySchema } from './content'

const FlagsSchema = z.record(z.string(), z.union([z.boolean(), z.number()]))

export const LifeSchema = z.object({
  id: z.string(),
  name: z.string(),
  sex: z.enum(['m', 'f']),
  raceId: z.string(),
  raceLevels: z.number(),
  age: z.number(),
  alive: z.boolean(),
  origin: z.object({
    earthDeath: z.string(),
    kingdom: z.string(),
    familyTier: FamilyTierSchema,
  }),
  stats: z.record(StatKeySchema, z.number()),
  health: z.number(),
  happiness: z.number(),
  gold: z.number(),
  cheatSkill: z.string(),
  jobs: z.array(z.object({ jobId: z.string(), level: z.number() })),
  focusJob: z.string().optional(),
  xp: z.number(),
  skills: z.array(z.object({ skillId: z.string(), tier: SkillTierSchema })),
  flags: FlagsSchema,
  cooldowns: z.record(z.string(), z.number()),
  seenEvents: z.array(z.string()),
  log: z.array(z.object({ age: z.number(), text: z.string() })),
  deathCause: z.string().optional(),
})
export type Life = z.infer<typeof LifeSchema>

export const MetaSchema = z.object({
  endingsUnlocked: z.array(z.string()),
  /** Event ids seen in the last 3 lives. */
  recentEvents: z.array(z.array(z.string())),
  totalLives: z.number(),
})
export type Meta = z.infer<typeof MetaSchema>

export const GameStateSchema = z.object({
  version: z.literal(1),
  seed: z.number(),
  rngState: z.number(),
  life: LifeSchema,
  meta: MetaSchema,
  pending: z.array(z.string()),
  chains: z.array(z.object({ id: z.string(), atAge: z.number() })),
  endingId: z.string().optional(),
})
export type GameState = z.infer<typeof GameStateSchema>
