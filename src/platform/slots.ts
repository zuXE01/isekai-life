import { CrestSchema,type Crest } from '../schemas/heraldry'
import { z } from 'zod'
import { GameStateSchema, MetaSchema, type GameState } from '../schemas/state'
import { deserialize } from './save'

const shared = MetaSchema.extend({
  crests:z.record(z.string(),CrestSchema).optional(),
  lastSlot: z.union([z.literal(1),z.literal(2),z.literal(3),z.literal(4),z.literal(5),z.literal(6)]).optional(),
  settings: z.object({ freshWorld:z.boolean().optional(),frame:z.string().optional(), largeText: z.boolean(), reducedMotion: z.boolean() })
})
const opening = z.object({
  kind: z.literal('origin'), step: z.enum(['earth','goddess','rebirth']),
  origin: z.object({ game: GameStateSchema, offers: z.array(z.string()).length(3),
    rngState: z.number().int(), rerolls: z.number().int().min(0).max(2) }),
  chosen: z.string().optional(),
})
export type Opening = z.infer<typeof opening>
export type Slot = 1 | 2 | 3 | 4 | 5 | 6
export const numbers: Slot[] = [1,2,3,4,5,6]
const key = (n: Slot) => 'isekai-life/slot/' + n
const account = 'isekai-life/meta'
const defaults = { endingsUnlocked: [], totalLives: 0, recentEvents: [], settings: { largeText: false, reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false } }

export function createSlots(db: Pick<Storage,'getItem'|'setItem'|'removeItem'> & {flush?:()=>Promise<void>}) {
  const meta = () => shared.parse(JSON.parse(db.getItem(account) ?? JSON.stringify(defaults)))
  const setMeta = (m: z.infer<typeof shared>) => db.setItem(account, JSON.stringify(shared.parse(m)))
  // Write the marker last so an interrupted import can be retried. Keep the legacy key intact.
  const marker = 'isekai-life/imported'
  if (!db.getItem(marker)) {
    const raw = db.getItem('isekai-life/save')
    if (raw && db.getItem(key(1)) === null) {
      const game = deserialize(raw)
      if (game) {
        setMeta({ ...meta(), ...game.meta })
        db.setItem(key(1), JSON.stringify(game))
      } else if (db.getItem(key(1) + '/backup') === null) {
        db.setItem(key(1) + '/backup', raw)
      }
    }
    db.setItem(marker,'1')
  }
  function read(n: Slot): Opening | GameState | null {
    const raw = db.getItem(key(n))
    if (raw === null) return null
    const parsed = opening.safeParse(JSON.parse(raw))
    if (parsed.success) return parsed.data
    const game = deserialize(raw)
    if (!game) throw new Error('Unreadable slot ' + n + '. Save preserved.')
    const { settings: _settings, lastSlot: _lastSlot, crests:_crests, ...progress } = meta()
    return { ...game, meta: progress }
  }
  function write(n: Slot, value: GameState | Opening, crest?:Crest) {
    const valid = 'kind' in value ? opening.parse(value) : GameStateSchema.parse(value)
    if (!('kind' in valid)) {
      const current = meta()
      setMeta({ ...current, ...valid.meta, lastSlot:n,
        crests:valid.endingId && crest?{...current.crests,[valid.endingId]:crest}:current.crests,
        totalLives: Math.max(current.totalLives, valid.meta.totalLives),
        endingsUnlocked: [...new Set([...current.endingsUnlocked, ...valid.meta.endingsUnlocked])],
      })
    }
    db.setItem(key(n), JSON.stringify(valid))
  }
  function remove(n: Slot) {
    db.removeItem(key(n))
    db.removeItem(key(n) + '/backup')
  }
  function clearAll() {
    numbers.forEach(remove)
    for (const k of [account,'isekai-life/save','isekai-life/save-backup']) db.removeItem(k)
  }
  return { db, flush:()=>db.flush?.() ?? Promise.resolve(), meta, setMeta, read, write, remove, clearAll,
    backup: (n: Slot, raw: string) => db.setItem(key(n) + '/backup', raw) }
}
