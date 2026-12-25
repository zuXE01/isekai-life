import { describe, expect, it } from 'vitest'
import { availableActions, performAction, type Action } from '../../src/engine/actions'
import { rngFromState } from '../../src/engine/rng'
import { advanceYear } from '../../src/engine/year'
import type { GameState, Life, Rank } from '../../src/engine/types'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'

const content = makeContent({ events: [makeEvent({ id: 'e1' })] })
const member = (rank: Rank = 'F', rep = 0): NonNullable<Life['guild']> => ({ guildId: 'adventurers', rank, reputation: rep })
const at = (life: Parameters<typeof makeLife>[0], extra: Partial<GameState> = {}) =>
  makeState({ life: makeLife({ age: 20, ...life }), ...extra })
const option = (s: GameState, a: Action) =>
  availableActions(s, content).find((o) => JSON.stringify(o.action) === JSON.stringify(a))
/** An rngState whose next d100 satisfies pred. */
function stateWhere(pred: (n: number) => boolean): number {
  for (let s = 1; s < 100000; s++) if (pred(rngFromState(s).d100())) return s
  throw new Error('none')
}

describe('joining a guild', () => {
  it('is too early at 14', () => {
    const o = option(at({ age: 14 }), { type: 'join_guild', guild: 'adventurers' })
    expect(o).toMatchObject({ enabled: false, reason: 'Too young · from age 15' })
  })
  it('respects guild requirements', () => {
    expect(option(at({ stats: { mag: 10 } }), { type: 'join_guild', guild: 'tower' })).toMatchObject({ enabled: false, reason: 'Requirements not met' })
    expect(option(at({ stats: { mag: 30 } }), { type: 'join_guild', guild: 'tower' })?.enabled).toBe(true)
  })
  it('registers at rank F with a 3-quest board for one action point', () => {
    const r = performAction(at({}), content, { type: 'join_guild', guild: 'adventurers' })
    expect(r.state.life.guild).toEqual({ guildId: 'adventurers', rank: 'F', reputation: 0 })
    expect(r.state.life.questBoard).toHaveLength(3)
    expect(r.state.life.actionPoints).toBe(2)
    expect(r.logs).toContain('You registered with the Test Guild at rank F.')
  })
  it('stops offering joins once a member', () => {
    const s = at({ guild: member() })
    expect(availableActions(s, content).some((o) => o.action.type === 'join_guild')).toBe(false)
  })
})

describe('quests', () => {
  const board: Life['questBoard'] = [{ templateId: 'rats', rank: 'F' }, { templateId: 'escort', rank: 'F' }, { templateId: 'herbs', rank: 'E' }]
  it('labels each board slot', () => {
    expect(option(at({ guild: member(), questBoard: board }), { type: 'quest', slot: 2 })?.label).toBe('Quest (E): Gather Moonherbs')
  })
  it('pays gold, reputation and xp on success and leaves the board', () => {
    const s = at({ guild: member(), questBoard: board, stats: { str: 100 }, jobs: [{ jobId: 'swordsman', level: 1 }], focusJob: 'swordsman' },
      { rngState: stateWhere((n) => n > 5) })
    const r = performAction(s, content, { type: 'quest', slot: 0 })
    expect(r.state.life.gold).toBe(22)
    expect(r.state.life.guild!.reputation).toBe(10)
    expect(r.state.life.xp).toBe(20)
    expect(r.state.life.questBoard.map((q) => q.templateId)).toEqual(['escort', 'herbs'])
    expect(r.logs[0]).toBe('Quest done: Rats in the Granary (+22 gold, +10 rep).')
  })
  it('costs health on failure', () => {
    const s = at({ guild: member(), questBoard: board, stats: { str: 0, luk: 0 }, health: 80 }, { rngState: stateWhere((n) => n > 5 && n < 60) })
    const r = performAction(s, content, { type: 'quest', slot: 0 })
    expect(r.state.life.health).toBe(70)
    expect(r.logs[0]).toBe('Quest failed: Rats in the Granary.')
  })
  it('kills on a failure that empties health', () => {
    const s = at({ guild: member(), questBoard: board, stats: { str: 0, luk: 0 }, health: 10 }, { rngState: stateWhere((n) => n > 5 && n < 60) })
    const r = performAction(s, content, { type: 'quest', slot: 0 })
    expect(r.state.life.alive).toBe(false)
    expect(r.state.life.deathCause).toBe('quest')
    expect(availableActions(r.state, content).every((o) => o.reason === 'Life is over')).toBe(true)
  })
})

describe('promotion', () => {
  it('appears only at the reputation threshold', () => {
    expect(option(at({ guild: member('F', 99) }), { type: 'rank_trial' })).toBeUndefined()
    expect(option(at({ guild: member('F', 100) }), { type: 'rank_trial' })?.label).toBe('Promotion trial: rank E')
  })
  it('promotes on success', () => {
    const s = at({ guild: member('F', 100), stats: { str: 100 } }, { rngState: stateWhere((n) => n > 5) })
    const r = performAction(s, content, { type: 'rank_trial' })
    expect(r.state.life.guild!.rank).toBe('E')
    expect(r.logs[0]).toBe('Promoted to rank E!')
  })
  it('costs 10% reputation on failure', () => {
    const s = at({ guild: member('F', 105), stats: { str: 0, luk: 0 } }, { rngState: stateWhere((n) => n > 5 && n < 60) })
    const r = performAction(s, content, { type: 'rank_trial' })
    expect(r.state.life.guild).toMatchObject({ rank: 'F', reputation: 94 })
  })
  it('has no trial at S+', () => {
    expect(option(at({ guild: member('S+', 99999) }), { type: 'rank_trial' })).toBeUndefined()
  })
})

describe('duels', () => {
  it('lists duelists up to one rank above yours', () => {
    const ids = (s: GameState) => availableActions(s, content).filter((o) => o.action.type === 'duel').map((o) => (o.action as { duelist: string }).duelist)
    expect(ids(at({}))).toEqual(['still_kid'])
    expect(ids(at({ guild: member('E') }))).toEqual(['tempest_ace', 'still_kid'])
  })
  it('pays the purse and first-win reputation', () => {
    const s = at({ actionPoints:6, guild: member('F'), stats: { str: 100 } }, { rngState: stateWhere((n) => n > 50) })
    const r = performAction(s, content, { type: 'duel', duelist: 'still_kid' })
    expect(r.state.life.gold).toBe(5)
    expect(r.state.life.guild!.reputation).toBe(5)
    expect(r.state.life.flags.beat_still_kid).toBe(true)
    expect(r.logs[0]).toBe('You beat Pell in a duel (+5 gold).')
    const again = performAction({ ...r.state, rngState: s.rngState }, content, { type: 'duel', duelist: 'still_kid' })
    expect(again.state.life.gold).toBe(10)
    expect(again.state.life.guild!.reputation).toBe(5)
  })
  it('hurts and can kill on a loss', () => {
    const s = at({ stats: { str: 0, mag: 0 }, health: 5 }, { rngState: 1 })
    const r = performAction(s, makeContent({ duelists: [{ ...content.duelists[1], power: 500 }] }), { type: 'duel', duelist: 'still_kid' })
    expect(r.logs[0]).toBe('Pell beat you in a duel.')
    expect(r.state.life).toMatchObject({ alive: false, deathCause: 'duel' })
  })
})

describe('the year', () => {
  it('rerolls the quest board for members', () => {
    const s = at({ guild: member('D'), questBoard: [] })
    expect(advanceYear(s, content).life.questBoard).toHaveLength(3)
  })
})
