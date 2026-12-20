import { z } from 'zod'
import { RankSchema, RoleSchema, SkillTierSchema, StatKeySchema } from './content'

const FlagsSchema = z.record(z.string(), z.union([z.boolean(), z.number()]))

const Stat = z.number().finite().min(0).max(100)
const Pct = z.number().finite().min(0).max(100)

export const PersonSchema = z.object({
  id: z.string(),
  name: z.string(),
  sex: z.enum(['m', 'f']),
  raceId: z.string(),
  role: RoleSchema,
  /** The player's age when this person was born (negative for older people). */
  bornAt: z.number().int(),
  affinity: z.number().int().min(-100).max(100),
  alive: z.boolean(),
  power: z.number().int().min(0).max(150),
  inParty: z.boolean(),
  tribeMember: z.boolean().optional(),
  bud: z.boolean().optional(),
  bonded: z.boolean().optional(),
  diedAt: z.number().optional(),
})
export type Person = z.infer<typeof PersonSchema>

export const BloodlineSchema = z.object({
  name: z.string(),
  generation: z.number().int().min(1),
  inheritedBonus: z.partialRecord(StatKeySchema, z.number().int().min(0).max(20)),
  ancestors: z.array(z.object({ name: z.string(), raceId: z.string(), age: z.number(), endingId: z.string().optional() })),
})
export type Bloodline = z.infer<typeof BloodlineSchema>

export const LifeSchema = z.object({
  id: z.string(),
  name: z.string(),
  sex: z.enum(['m', 'f']),
  raceId: z.string(),
  class: z.enum(['commoner', 'merchant', 'noble', 'royal']).optional(),
  standing: z.number().int().min(-100).max(100),
  magic: z.object({
    awakened: z.boolean(),
    knownSchools: z.array(z.string()),
    awakenRolls: z.number().int().min(0),
  }),
  evolution: z.object({
    stage: z.number().int().min(0).max(3),
    form: z.string().nullable(),
    guise: z.boolean(),
  }),
  tribeRank: z.number().int().min(0).max(5).optional(),
  raceLevels: z.number().int().min(0),
  age: z.number().int().min(0),
  alive: z.boolean(),
  origin: z.object({
    earthDeath: z.string(),
    kingdom: z.string(),
  }),
  stats: z.object({
    str: Stat,
    mag: Stat,
    cha: Stat,
    luk: Stat,
    kar: z.number().finite().min(-100).max(100),
  }),
  health: Pct,
  happiness: Pct,
  gold: z.number().finite().min(0),
  cheatSkill: z.string(),
  jobs: z.array(z.object({ jobId: z.string(), level: z.number().int().min(0).max(15) })),
  focusJob: z.string().optional(),
  xp: z.number(),
  skills: z.array(z.object({ skillId: z.string(), tier: SkillTierSchema })),
  flags: FlagsSchema,
  cooldowns: z.record(z.string(), z.number()),
  seenEvents: z.array(z.string()),
  log: z.array(z.object({ age: z.number(), text: z.string() })),
  deathCause: z.string().optional(),
  actionPoints: z.number().int().min(0).max(3),
  mana: z.number().finite().min(0),
  manaMax: z.number().int().min(0).max(999),
  mastery: z.record(
    z.string(),
    z.object({ rank: z.number().int().min(0).max(7), progress: z.number().int().min(0).max(100) }),
  ),
  techniques: z.array(z.string()),
  guild: z
    .object({ guildId: z.string(), rank: RankSchema, reputation: z.number().int().min(0) })
    .optional(),
  questBoard: z.array(z.object({ templateId: z.string(), rank: RankSchema })).max(3),
  deepestFloor: z.record(z.string(), z.number().int().min(0)),
  inventory: z.array(z.object({
    uid: z.string().min(1),
    itemId: z.string().min(1),
    years: z.number().int().min(0),
    soulName: z.string().optional(),
    arcane: z.object({ pathId: z.string(), step: z.number().int().min(5).max(9) }).optional(),
  })).max(20),
  path: z.object({ pathId: z.string(), step: z.number().int().min(5).max(9), digestion: Pct }).optional(),
  sanity: Pct.optional(),
  equipped: z.object({
    weapon: z.string().optional(),
    armor: z.string().optional(),
    accessory: z.string().optional(),
  }),
  nextItemUid: z.number().int().positive(),
  dive: z
    .object({
      dungeonId: z.string(),
      floor: z.number().int().min(0),
      loot: z.number().finite().min(0),
      xp: z.number().finite().min(0),
      items: z.array(z.string()),
    })
    .optional(),
  people: z.array(PersonSchema),
})
  .superRefine((life, ctx) => {
    const monster = life.raceId === 'slime' || life.raceId === 'goblin'
    if (monster && life.class !== undefined) ctx.addIssue({ code: 'custom', path: ['class'], message: 'monsters do not have a class' })
    if (!monster && life.class === undefined) ctx.addIssue({ code: 'custom', path: ['class'], message: 'humanoids require a class' })
    if (life.raceId === 'goblin' && life.tribeRank === undefined) ctx.addIssue({ code: 'custom', path: ['tribeRank'], message: 'goblins require a tribe rank' })
    if (!life.magic.awakened && (life.mana !== 0 || life.manaMax !== 0)) {
      ctx.addIssue({ code: 'custom', path: ['magic'], message: 'unawakened lives have no visible mana reserve' })
    }
  })
  .refine((l) => l.raceLevels + l.jobs.reduce((n, j) => n + j.level, 0) <= 100, {
    message: 'character level (raceLevels + job levels) must be <= 100',
  })
  .refine((l) => l.mana <= l.manaMax, { message: 'mana must be <= manaMax' })
export type Life = z.infer<typeof LifeSchema>

export const MetaSchema = z.object({
  endingsUnlocked: z.array(z.string()),
  /** Event ids seen in the last 3 lives. */
  recentEvents: z.array(z.array(z.string())),
  totalLives: z.number(),
})
export type Meta = z.infer<typeof MetaSchema>

export const GameStateSchema = z.object({
  version: z.literal(7),
  seed: z.number().int().min(0),
  rngState: z.number().int().min(0),
  life: LifeSchema,
  bloodline: BloodlineSchema,
  meta: MetaSchema,
  pending: z.array(z.string()),
  chains: z.array(z.object({ id: z.string(), atAge: z.number() })),
  endingId: z.string().optional(),
})
export type GameState = z.infer<typeof GameStateSchema>
