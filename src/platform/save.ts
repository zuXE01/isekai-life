import { GameStateSchema } from '../schemas/state'
import type { GameState } from '../engine/types'

export interface SaveStore {
  load(): Promise<string | null>
  save(raw: string): Promise<void>
  clear(): Promise<void>
  /** Keep a raw save we cannot read (e.g. from a newer game version) before it is overwritten. */
  backup(raw: string): Promise<void>
}

const KEY = 'isekai-life/save'
const BACKUP_KEY = 'isekai-life/save-backup'
export const CURRENT_VERSION = 7

function hasLS(): boolean {
  try {
    return typeof localStorage !== 'undefined' && typeof localStorage?.getItem === 'function'
  } catch {
    return false
  }
}

export const localSaveStore: SaveStore = {
  async load() {
    try {
      return hasLS() ? localStorage.getItem(KEY) : null
    } catch {
      return null
    }
  },
  async save(raw) {
    try {
      if (hasLS()) localStorage.setItem(KEY, raw)
    } catch (error) {
      throw error
    }
  },
  async clear() {
    try {
      if (hasLS()) localStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
  },
  async backup(raw) {
    try {
      if (hasLS()) localStorage.setItem(BACKUP_KEY, raw)
    } catch {
      /* ignore */
    }
  },
}

export function memorySaveStore(): SaveStore & { backups: string[] } {
  let data: string | null = null
  const backups: string[] = []
  return {
    backups,
    async backup(raw) {
      backups.push(raw)
    },
    async load() {
      return data
    },
    async save(raw) {
      data = raw
    },
    async clear() {
      data = null
    },
  }
}

/** v1 → v2: Plan 2 adds action points, mana, mastery and techniques to the life. */
function migrateV1(data: unknown): unknown {
  const s = data as { life?: { stats?: { mag?: unknown } } & Record<string, unknown> } & Record<string, unknown>
  if (!s.life || typeof s.life !== 'object') return { ...s, version: 2 }
  const mag = typeof s.life.stats?.mag === 'number' ? s.life.stats.mag : 0
  const manaMax = 5 + Math.floor(mag / 10)
  return {
    ...s,
    version: 2,
    life: { actionPoints: 3, manaMax, mana: manaMax, mastery: {}, techniques: [], ...s.life },
  }
}

/** v2 → v3: Plan 3 adds the quest board and dungeon records (guild and dive start empty). */
function migrateV2(data: unknown): unknown {
  const s = data as { life?: Record<string, unknown> } & Record<string, unknown>
  if (!s.life || typeof s.life !== 'object') return { ...s, version: 3 }
  return { ...s, version: 3, life: { questBoard: [], deepestFloor: {}, ...s.life } }
}

/** v3 → v4: Plan 4 adds the people around the life and the bloodline (both start empty). */
function migrateV3(data: unknown): unknown {
  const s = data as { life?: Record<string, unknown> } & Record<string, unknown>
  const bloodline = { name: '', generation: 1, inheritedBonus: {}, ancestors: [] }
  if (!s.life || typeof s.life !== 'object') return { bloodline, ...s, version: 4 }
  return { bloodline, ...s, version: 4, life: { people: [], ...s.life } }
}

export const migrations: Record<number, (s: unknown) => unknown> = { 1: migrateV1, 2: migrateV2, 3: migrateV3 }

/** v4 → v5: gear, inventory, and found items in active dives start empty. */
function migrateV4(data: unknown): unknown {
  const s = data as { life?: Record<string, unknown> } & Record<string, unknown>
  if (!s.life || typeof s.life !== 'object') return { ...s, version: 5 }
  const dive = s.life.dive
  return {
    ...s,
    version: 5,
    life: {
      inventory: [],
      equipped: {},
      nextItemUid: 1,
      ...s.life,
      dive: dive && typeof dive === 'object' ? { items: [], ...(dive as Record<string, unknown>) } : dive,
    },
  }
}

migrations[4] = migrateV4

/** v5 → v6: race paths add class, standing, discovered magic and evolution state. */
function migrateV5(data: unknown): unknown {
  const s = data as { life?: Record<string, unknown> } & Record<string, unknown>
  if (!s.life || typeof s.life !== 'object') return { ...s, version: 6 }
  const life = s.life
  const raceId = typeof life.raceId === 'string' ? life.raceId : ''
  const monster = raceId === 'slime' || raceId === 'goblin'
  const origin = life.origin as { earthDeath?: string; kingdom?: string; familyTier?: string } | undefined
  const familyTier = origin?.familyTier
  const className = typeof life.class === 'string'
    ? life.class
    : familyTier === 'peasant' ? 'commoner' : familyTier
  const mastery = life.mastery && typeof life.mastery === 'object'
    ? life.mastery as Record<string, { rank?: number }>
    : {}
  const manaMax = typeof life.manaMax === 'number' ? life.manaMax : 0
  const learned = Object.entries(mastery).filter(([, m]) => (m?.rank ?? 0) > 0).map(([id]) => id)
  return {
    ...s,
    version: 6,
    life: {
      standing: raceId === 'human' || raceId === 'elf' || raceId === 'dwarf' ? 40 : monster ? -60 : 10,
      magic: { awakened: manaMax > 0 || learned.length > 0, knownSchools: learned, awakenRolls: 0 },
      evolution: { stage: 0, form: null, guise: false },
      ...life,
      origin: { earthDeath: origin?.earthDeath ?? '', kingdom: origin?.kingdom ?? '' },
      ...(monster ? { class: undefined } : { class: className ?? 'commoner' }),
      ...(raceId === 'goblin' ? { tribeRank: typeof life.tribeRank === 'number' ? life.tribeRank : 1 } : {}),
    },
  }
}

migrations[5] = migrateV5

/** v6 → v7: jobs, skills, Arcane Paths and Ascensions add optional life and vial state. */
function migrateV6(data: unknown): unknown {
  const s = data as { life?: Record<string, unknown> } & Record<string, unknown>
  return {
    ...s,
    version: 7,
    ...(s.life && typeof s.life === 'object'
      ? { life: { ...s.life, inventory: (s.life.inventory ?? []) } }
      : {}),
  }
}

migrations[6] = migrateV6

/** The version field of a raw save, or null if it can't be read. */
export function saveVersion(raw: string | null): number | null {
  if (raw === null) return null
  try {
    const v = (JSON.parse(raw) as { version?: unknown } | null)?.version
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

export function serialize(state: GameState): string {
  return JSON.stringify(state)
}

export function deserialize(raw: string | null): GameState | null {
  if (raw === null) return null
  try {
    let data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return null
    let v = (data as { version?: unknown }).version
    let version = typeof v === 'number' ? v : 0
    while (version < CURRENT_VERSION) {
      const m = migrations[version]
      if (!m) return null
      data = m(data)
      v = (data as { version?: unknown } | null)?.version
      version = typeof v === 'number' && v > version ? v : version + 1
    }
    const parsed = GameStateSchema.safeParse(data)
    return parsed.success ? (parsed.data as GameState) : null
  } catch {
    return null
  }
}
