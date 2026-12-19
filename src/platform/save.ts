import { GameStateSchema } from '../schemas/state'
import type { GameState } from '../engine/types'

export interface SaveStore {
  load(): Promise<string | null>
  save(raw: string): Promise<void>
  clear(): Promise<void>
}

const KEY = 'isekai-life/save'
export const CURRENT_VERSION = 2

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
    } catch {
      /* quota or blocked storage: ignore */
    }
  },
  async clear() {
    try {
      if (hasLS()) localStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
  },
}

export function memorySaveStore(): SaveStore {
  let data: string | null = null
  return {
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

export const migrations: Record<number, (s: unknown) => unknown> = { 1: migrateV1 }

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
