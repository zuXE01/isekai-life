import { canRevive, reviveLife } from '../engine/revive'
import { reward,webAds,type AdService } from '../platform/ads'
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
  actionInProgress: boolean
  saveError: boolean
  init(): Promise<void>
  ageUp(): Promise<void>
  choose(eventIdOrIndex: string | number, choiceId?: string): Promise<void>
  act(action: Action): Promise<void>
  revivalPending:boolean
  reviveFailed:boolean
  revive():Promise<void>
  acceptDeath():Promise<void>
  retrySave(): Promise<void>
  newLife(): Promise<void>
  /** Continue the line as one of the dead player's living children. */
  continueAs(childId: string): Promise<void>
}

export interface GameStoreOptions {
  ads?:AdService
  removeAds?:boolean
  seedSource?: () => number
}

const defaultSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]

export function createGameStore(save: SaveStore, content: Content, opts: GameStoreOptions = {}) {
  const seedSource = opts.seedSource ?? defaultSeed

  return createStore<GameStoreState>()((set, get) => {
    const ads=opts.ads??webAds
    let beforeDeath:GameState|null=null
    let writeSequence = 0
    let latestGame: GameState | null = null
    let writes = Promise.resolve()
    const persist = async (game: GameState) => {
      latestGame = game
      const sequence = ++writeSequence
      const write = writes.then(async () => {
        if (sequence !== writeSequence) return
        try {
          await save.save(serialize(game))
          if (sequence === writeSequence) set({ saveError: false })
        } catch {
          if (sequence === writeSequence) set({ saveError: true })
        }
      })
      writes = write.then(() => undefined, () => undefined)
      await write
    }

    // Settle a state: if the life ended, finish it now so pending/chains are cleared.
    const commit = async (next: GameState) => {
      const previous=get().game?.life
      if(previous?.id===next.life.id) {
        const old=new Set([...previous.skills.map(s=>s.skillId),...previous.techniques])
        const added=[...next.life.skills.map(s=>s.skillId),...next.life.techniques].filter(id=>!old.has(id))
        if(added.length)next={...next,life:{...next.life,acquiredAt:{
          ...next.life.acquiredAt,...Object.fromEntries(added.map(id=>[id,next.life.age]))
        }}}
      }
      const settled = !next.life.alive && next.endingId === undefined ? finishLife(next, content) : next
      set({ game: settled, status: settled.life.alive ? 'playing' : 'dead' })
      // A reward may still undo this death. Never merge an unconfirmed ending into shared progress.
      beforeDeath=!next.endingId && canRevive(settled) && (opts.removeAds || ads.ready('revive')) ? next:null
      set({revivalPending:!!beforeDeath,reviveFailed:false})
      await persist(beforeDeath??settled)
    }
    const transition = async (fn: () => Promise<void>) => {
      if (get().actionInProgress) return
      set({ actionInProgress: true })
      try {
        await fn()
      } finally {
        set({ actionInProgress: false })
      }
    }

    return {
      status: 'loading',
      revivalPending:false,
      reviveFailed:false,
      async revive(){
        await transition(async()=>{
          if(!beforeDeath) return
          set({reviveFailed:false})
          if(await reward(ads,'revive',!!opts.removeAds)) await commit(reviveLife(beforeDeath))
          else set({reviveFailed:true})
        })
      },
      async acceptDeath(){
        await transition(async()=>{
          const game=get().game
          if(beforeDeath && game) await commit(game)
        })
      },
      game: null,
      actionInProgress: false,
      saveError: false,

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
        const knownItems = new Set(content.items.map((item) => item.id))
        const knownPathStep = (pathId: string, step: number) =>
          content.paths.some((path) => path.id === pathId && path.steps.some((entry) => entry.step === step))
        const clean = loaded ? {
          ...loaded,
          pending: loaded.pending.filter(known),
          chains: loaded.chains.filter((c) => known(c.id)),
          life: (() => {
            const inventory = loaded.life.inventory.filter((item) => {
              const exists = knownItems.has(item.itemId)
              if (!exists) console.warn(`Dropped unknown saved item "${item.itemId}".`)
              const knownArcane = !item.arcane || knownPathStep(item.arcane.pathId, item.arcane.step)
              if (!knownArcane) console.warn(`Dropped vial with unknown saved path "${item.arcane?.pathId}".`)
              return exists && knownArcane
            })
            const equipped: GameState['life']['equipped'] = { ...loaded.life.equipped }
            for (const slot of ['weapon', 'armor', 'accessory'] as const) {
              const owned = inventory.find((item) => item.uid === equipped[slot])
              const definition = owned && content.items.find((item) => item.id === owned.itemId)
              if (!owned || definition?.slot !== slot) delete equipped[slot]
            }
            const dive = loaded.life.dive
            const diveItems = dive?.items.filter((id) => {
              const exists = knownItems.has(id)
              if (!exists) console.warn(`Dropped unknown dive item "${id}".`)
              return exists
            })
            const path = loaded.life.path && knownPathStep(loaded.life.path.pathId, loaded.life.path.step)
              ? loaded.life.path
              : undefined
            if (loaded.life.path && !path) console.warn(`Dropped unknown saved path "${loaded.life.path.pathId}".`)
            const enrolled=content.schools.find(s=>s.id===loaded.life.enrollment)
            const enrollment=enrolled && loaded.life.magic.knownSchools.includes(enrolled.id) &&
              (loaded.life.mastery[enrolled.id]?.rank??0)<enrolled.maxRank ? enrolled.id : undefined
            return { ...loaded.life, enrollment, inventory, equipped, path, dive: dive ? { ...dive, items: diveItems ?? [] } : undefined }
          })(),
        } : null
        await commit(
          clean
            ? clean
            : newGame(seedSource(), content),
        )
      },

      async ageUp() {
        await transition(async () => {
          const { status, game } = get()
          if (status !== 'playing' || !game || game.pending.length > 0) return
          let next: GameState
          try {
            next = advanceYear(game, content)
          } catch {
            return
          }
          await commit(next)
        })
      },

      async choose(eventIdOrIndex, choiceId) {
        await transition(async () => {
          const { status, game } = get()
          if (status !== 'playing' || !game || game.pending.length === 0) return
          const eventId = game.pending[0]
          if (typeof eventIdOrIndex === 'string' && eventIdOrIndex !== eventId) return
          const event = content.eventsById.get(eventId)
          if (!event) return
          const index = typeof eventIdOrIndex === 'number'
            ? eventIdOrIndex
            : event.choices.findIndex((choice, i) => choice.id === choiceId || String(i) === choiceId)
          if (!Number.isInteger(index) || index < 0 || !event.choices[index]) return
          let next: GameState
          try {
            next = resolveChoice(game, content, index).state
          } catch {
            return
          }
          await commit(next)
        })
      },

      async act(action) {
        await transition(async () => {
          const { status, game } = get()
          if (status !== 'playing' || !game) return
          let next: GameState
          try {
            next = performAction(game, content, action).state
          } catch {
            return
          }
          await commit(next)
        })
      },

      async retrySave() {
        if (!latestGame) return
        await persist(latestGame)
      },

      async newLife() {
        if(get().actionInProgress) return
        const { status, game } = get()
        if (status !== 'dead' || !game) return
        await commit(newGame(seedSource(), content, game.meta))
      },

      async continueAs(childId) {
        if(get().actionInProgress) return
        const { status, game } = get()
        if (status !== 'dead' || !game) return
        let next: GameState
        try {
          next = continueAsHeir(game, childId, content)
        } catch {
          return
        }
        // Write the finished life first, so its ending and arms are kept.
        if (beforeDeath) await persist(game)
        await commit(next)
      },
    }
  })
}

export type GameStore = ReturnType<typeof createGameStore>
