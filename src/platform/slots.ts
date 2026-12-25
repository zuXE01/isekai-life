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
  const meta = (): z.infer<typeof shared> => {
    const raw = db.getItem(account)
    if (raw === null) return shared.parse(defaults)
    let data: unknown
    try { data = JSON.parse(raw) } catch { /* Nothing in it can be read. */ }
    const whole = shared.safeParse(data)
    if (whole.success) return whole.data
    // Keep the damaged record, and carry on with the parts that still make sense.
    if (db.getItem(account + '/backup') === null) db.setItem(account + '/backup', raw)
    const parts = Object.entries(data && typeof data === 'object' ? data : {}).filter(([k, v]) =>
      k in shared.shape && shared.shape[k as keyof typeof shared.shape].safeParse(v).success)
    return shared.parse({ ...defaults, ...Object.fromEntries(parts) })
  }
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
    const data = JSON.parse(raw)
    let parsed = opening.safeParse(data)
    if (!parsed.success && data?.kind === 'origin') {
      // An opening holds a whole game, which may come from an older version.
      const game = deserialize(JSON.stringify(data.origin?.game ?? null))
      parsed = opening.safeParse({ ...data, origin: { ...data.origin, game } })
    }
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
    // Slot 1's backup may be the old save the title screen still offers to delete.
    if (n !== 1 || !lost()) db.removeItem(key(n) + '/backup')
  }
  /** A save from before slots existed that could not be opened. It is still in storage. */
  const lost = () => {
    const raw = db.getItem('isekai-life/save')
    return raw !== null && db.getItem(key(1) + '/backup') === raw
  }
  const forgetLost = () => {
    db.removeItem(key(1) + '/backup')
    db.removeItem('isekai-life/save')
  }
  function clearAll() {
    forgetLost()
    numbers.forEach(remove)
    for (const k of [account,account+'/backup','isekai-life/save','isekai-life/save-backup']) db.removeItem(k)
  }
  return { db, flush:()=>db.flush?.() ?? Promise.resolve(), meta, setMeta, read, write, remove, clearAll, lost, forgetLost,
    backup: (n: Slot, raw: string) => db.setItem(key(n) + '/backup', raw) }
}
