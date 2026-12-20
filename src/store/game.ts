import { createStore } from 'zustand/vanilla'
import { performAction, type Action } from '../engine/actions'
import { finishLife } from '../engine/death'
import { continueAsHeir } from '../engine/heir'
import { newGame } from '../engine/life'
import { resolveChoice } from '../engine/resolve'
import type { Content, GameState } from '../engine/types'
import { advanceYear } from '../engine/year'
import { CURRENT_VERSION, deserialize, saveVersion, serialize } from '../platform/save'
import type { SaveStore } from '../platform/save'

export type GameStatus = 'loading' | 'playing' | 'dead'

export interface GameStoreState {
  status: GameStatus
  game: GameState | null
  init(): Promise<void>
  ageUp(): Promise<void>
  choose(i: number): Promise<void>
  act(action: Action): Promise<void>
  newLife(): Promise<void>
  /** Continue the line as one of the dead player's living children. */
  continueAs(childId: string): Promise<void>
}

export interface GameStoreOptions {
  seedSource?: () => number
}

const defaultSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

export function createGameStore(save: SaveStore, content: Content, opts: GameStoreOptions = {}) {
  const seedSource = opts.seedSource ?? defaultSeed

  return createStore<GameStoreState>()((set, get) => {
    const persist = async (game: GameState) => {
      try {
        await save.save(serialize(game))
      } catch {
        /* a failed save must never break play */
      }
    }

    // Settle a state: if the life ended, finish it now so pending/chains are cleared.
    const commit = async (next: GameState) => {
      const settled = !next.life.alive && next.endingId === undefined ? finishLife(next, content) : next
      set({ game: settled, status: settled.life.alive ? 'playing' : 'dead' })
      await persist(settled)
    }

    return {
      status: 'loading',
      game: null,

      async init() {
        let raw: string | null = null
        try {
          raw = await save.load()
        } catch {
          raw = null
        }
        const loaded = deserialize(raw)
        if (!loaded && raw !== null && (saveVersion(raw) ?? 0) > CURRENT_VERSION) {
          try {
            await save.backup(raw)
          } catch {
            /* keep going: a fresh game is better than a dead screen */
          }
        }
        const known = (id: string) => content.eventsById.has(id)
        await commit(
          loaded
            ? { ...loaded, pending: loaded.pending.filter(known), chains: loaded.chains.filter((c) => known(c.id)) }
            : newGame(seedSource(), content),
        )
      },

      async ageUp() {
        const { status, game } = get()
        if (status !== 'playing' || !game || game.pending.length > 0) return
        let next: GameState
        try {
          next = advanceYear(game, content)
        } catch {
          return
        }
        await commit(next)
      },

      async choose(i) {
        const { status, game } = get()
        if (status !== 'playing' || !game || game.pending.length === 0) return
        let next: GameState
        try {
          next = resolveChoice(game, content, i).state
        } catch {
          if (content.eventsById.has(game.pending[0])) return
          next = { ...game, pending: game.pending.slice(1) }
        }
        await commit(next)
      },

      async act(action) {
        const { status, game } = get()
        if (status !== 'playing' || !game) return
        let next: GameState
        try {
          next = performAction(game, content, action).state
        } catch {
          return
        }
        await commit(next)
      },

      async newLife() {
        const { status, game } = get()
        if (status !== 'dead' || !game) return
        await commit(newGame(seedSource(), content, game.meta))
      },

      async continueAs(childId) {
        const { status, game } = get()
        if (status !== 'dead' || !game) return
        let next: GameState
        try {
          next = continueAsHeir(game, childId, content)
        } catch {
          return
        }
        await commit(next)
      },
    }
  })
}

export type GameStore = ReturnType<typeof createGameStore>
