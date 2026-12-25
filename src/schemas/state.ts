import { CrestSchema } from './heraldry'
import { z } from 'zod'
import { RankSchema, RoleSchema, SkillTierSchema, StatKeySchema } from './content'

const FlagsSchema = z.record(z.string(), z.union([z.boolean(), z.number(), z.string()]))

const Stat = z.number().finite().min(0).max(100)
const Pct = z.number().finite().min(0).max(100)

export const PersonSchema = z.object({
  appearance:z.array(z.number().int().min(0).max(23)).length(9).optional(),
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
  health: z.number().finite().min(0).max(100).default(100),
  inParty: z.boolean(),
  tribeMember: z.boolean().optional(),
  bud: z.boolean().optional(),
  bonded: z.boolean().optional(),
  diedAt: z.number().optional(),
  traits: z.array(z.enum(['proud', 'greedy', 'loyal', 'reckless', 'kind', 'jealous', 'ambitious', 'timid', 'pious', 'cunning', 'honest', 'restless'])).default([]),
  ambition: z.object({ kind: z.string(), progress: z.number().finite().min(0), outcome: z.enum(['success', 'failure']).optional() }).nullable().default(null),
  remembers: z.array(z.string()).default([]),
  debt: z.number().int().min(-3).max(3).default(0),
  regard: z.number().int().min(-100).max(100).default(0),
})
export type Person = z.infer<typeof PersonSchema>

export const BloodlineSchema = z.object({
  dawnUsed: z.boolean().optional(),
  name: z.string(),
  generation: z.number().int().min(1),
  inheritedBonus: z.partialRecord(StatKeySchema, z.number().int().min(0).max(20)),
  ancestors: z.array(z.object({ lastBreakthrough:z.string().optional(), crest:CrestSchema.optional(), name: z.string(), raceId: z.string(), age: z.number(), endingId: z.string().optional(), epitaph: z.string().optional(), memories: z.array(z.string()).optional() })),
  mystery: z.object({ chapter: z.number().int().min(0) }).optional(),
})
export type Bloodline = z.infer<typeof BloodlineSchema>

const PracticeSchema = z.object({
  source: z.string().min(1),
  study: z.number().int().min(0).max(10),
  field: z.number().int().min(0).max(10),
  stage: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  branch: z.enum(['study', 'field']),
}).strict().refine(p => p.study + p.field <= 10 && p.study + p.field >= [0, 4, 10][p.stage])

const GrowthSchema = z.object({
  lastAge: z.number().int().nonnegative().optional(),
  skill: PracticeSchema.optional(),
  magic: PracticeSchema.optional(),
  martial: PracticeSchema.optional(),
  sword: PracticeSchema.optional(),
}).strict()

export const LifeSchema = z.object({
  acquiredAt:z.record(z.string(),z.number().int().nonnegative()).optional(),
  enrollment: z.string().optional(),
  enrolledAt: z.number().int().nonnegative().optional(),
  theory: z.number().int().min(0).max(5).optional(),
  weaponPractice: z.record(z.string(),z.object({
    drills:z.number().int().min(0).max(100), fights:z.number().int().min(0).max(100)
  })).optional(),
  appearance: z.array(z.number().int().min(0).max(23)).length(9).optional(),
  finalMoment: z.string().optional(),
  growth: GrowthSchema.optional(),
  breakthroughs: z.array(z.object({age:z.number().int().nonnegative(), text:z.string()})).max(8).optional(),
  shopRank: RankSchema.optional(),
  id: z.string(),
  name: z.string(),
  sex: z.enum(['m', 'f']),
  raceId: z.string(),
  class: z.enum(['commoner', 'merchant', 'noble', 'royal']).optional(),
  standing: z.record(z.string(), z.number().int().min(-100).max(100)),
  kingdom: z.string(),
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
    /** Class at birth. Missing for monstrous races and older saves. */
    class: z.enum(['commoner', 'merchant', 'noble', 'royal']).optional(),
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
  jobs: z.array(z.object({ jobId: z.string(), level: z.number().int().min(0).max(60) })),
  /** The permanent class, oldest form first. Missing in lives begun before classes were permanent. */
  vocation: z.object({
    line: z.array(z.string()).min(1).max(3), ceremony: z.boolean().optional(), rerolled: z.boolean().optional(),
  }).optional(),
  focusJob: z.string().optional(),
  career: z.object({
    version: z.literal(1),
    combat: z.string().optional(),
    profession: z.string().optional(),
    bank: z.record(z.string(), z.number().finite().nonnegative()),
  }).optional(),
  xp: z.number(),
  skills: z.array(z.object({
    skillId: z.string(),
    tier: z.preprocess(value => value === 'extra' ? 'uncommon' : value, SkillTierSchema),
  })),
  flags: FlagsSchema,
  cooldowns: z.record(z.string(), z.number()),
  seenEvents: z.array(z.string()),
  log: z.array(z.object({ age: z.number(), text: z.string() })),
  deathCause: z.string().optional(),
  actionPoints: z.number().int().min(0).max(15),
  annualAP: z.number().int().min(3).max(15).optional(),
  routine: z.array(z.enum(['str','mag','cha','luk','train_mana','theory','study','weapon_drill','train_class','talk','rest'])).max(15).optional(),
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
    arcane: z.object({ pathId: z.string(), step: z.number().int().min(0).max(9) }).optional(),
  })).max(20),
  path: z.object({ pathId: z.string(), step: z.number().int().min(0).max(9), digestion: Pct }).optional(),
  sanity: Pct.optional(),
  equipped: z.object({
    weapon: z.string().optional(),
    armor: z.string().optional(),
    accessory: z.string().optional(),
  }),
  nextItemUid: z.number().int().positive(),
  properties: z.array(z.object({
    uid: z.string().min(1),
    propertyId: z.string().min(1),
    level: z.number().int().min(0).max(3),
    unpaid: z.number().int().min(0).max(2),
    /** What it was bought for. Homes bought before this was recorded have none. */
    paid: z.number().optional(),
  })).max(5),
  businesses: z.array(z.object({
    uid: z.string().min(1),
    businessId: z.string().min(1),
    level: z.number().int().min(1).max(5),
    years: z.number().int().min(0),
  })).max(3),
  home: z.string().optional(),
  nextHoldingUid: z.number().int().positive(),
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
  memories: z.array(z.object({
    id: z.string().min(1), age: z.number().int().min(0), text: z.string(), tags: z.array(z.string()),
    weight: z.number().int().min(1).max(3), inherited: z.boolean().optional(),
  })).max(30).default([]),
  arcs: z.array(z.object({
    id: z.string().min(1), beat: z.number().int().min(0), nextAt: z.number().int().min(0),
    branch: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])), ended: z.boolean().optional(),
  })).refine(arcs => arcs.filter(arc => !arc.ended).length <= 2, 'At most two active arcs').default([]),
  goddess: z.object({ favour: z.number().int().min(-50).max(50), boonUsed: z.boolean() }).default({ favour: 0, boonUsed: false }),
  earth: z.object({
    strength: z.union([z.literal(0), z.literal(0.25), z.literal(0.5), z.literal(1)]),
    introduced: z.array(z.string()),
  }).default({ strength: 1, introduced: [] }),
  secret: z.object({ id: z.string(), revealed: z.boolean() }).optional(),
  /** Someone the Unsigner crossed out. */
  unwritten: PersonSchema.optional(),
  epitaph: z.string().optional(),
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
  .refine((l) => l.raceLevels + l.jobs.reduce((n, j) => n + (l.vocation && j.jobId !== l.vocation.line.at(-1) ? 0 : j.level), 0) <= 100, {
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
  version: z.literal(9),
  seed: z.number().int().min(0),
  rngState: z.number().int().min(0),
  life: LifeSchema,
  bloodline: BloodlineSchema,
  meta: MetaSchema,
  pending: z.array(z.string()),
  chains: z.array(z.object({ id: z.string(), atAge: z.number() })),
  endingId: z.string().optional(),
  seeds: z.array(z.object({
    id: z.string().min(1), event: z.string().min(1), from: z.number().int().min(0),
    to: z.number().int().min(0), carry: z.enum(['life', 'bloodline']), plantedBy: z.string(),
  })).default([]),
  world: z.object({
    year: z.number().int().min(0),
    events: z.array(z.object({
      id: z.string(), kingdom: z.string().optional(), kingdoms: z.array(z.string()).optional(),
      start: z.number().int(), end: z.number().int(),
    })).max(2),
    history:z.array(z.object({year:z.number().int(),title:z.string(),text:z.string(),icon:z.string()})).max(100).optional(),
    deeds: z.array(z.object({ id: z.string(), text: z.string(), by: z.string(), generation: z.number().int().min(1), year: z.number().int() })).max(50),
    flags: z.record(z.string(), z.boolean()),
    festivalsSeen: z.record(z.string(), z.number().int().min(0)),
  }).default({ year: 0, events: [], deeds: [], flags: {}, festivalsSeen: {} }),
  news: z.array(z.object({ year: z.number().int().min(0), text: z.string() })).max(12).default([]),
})
export type GameState = z.infer<typeof GameStateSchema>
