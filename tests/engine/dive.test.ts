import { describe, expect, it } from 'vitest'
import { availableActions, performAction, type Action } from '../../src/engine/actions'
import { rngFromState } from '../../src/engine/rng'
import { advanceYear } from '../../src/engine/year'
import type { Content, GameState, Life } from '../../src/engine/types'
import { makeContent, makeEvent, makeLife, makeState } from '../helpers/fixtures'

const content = makeContent({ events: [makeEvent({ id: 'e1' })] })
const easy = makeContent({
  events: [makeEvent({ id: 'e1' })],
  dungeons: [{ ...content.dungeons[0], dangerPerFloor: 1 }, content.dungeons[1]],
})
const member = (rank: Life['guild'] extends undefined ? never : 'F' | 'D' = 'F') => ({ guildId: 'adventurers', rank, reputation: 0 })
const strong = { age: 20, stats: { str: 100, mag: 0 }, guild: member() }
const weak = { age: 20, stats: { str: 0, mag: 0, luk: 0 }, guild: member() }
const at = (life: Parameters<typeof makeLife>[0], extra: Partial<GameState> = {}) => makeState({ life: makeLife(life), ...extra })
const act = (s: GameState, a: Action, c: Content = content) => performAction(s, c, a)
const option = (s: GameState, a: Action, c: Content = content) =>
  availableActions(s, c).find((o) => JSON.stringify(o.action) === JSON.stringify(a))
function stateWhere(pred: (n: number) => boolean): number {
  for (let s = 1; s < 100000; s++) if (pred(rngFromState(s).d100())) return s
  throw new Error('none')
}
const enterCave: Action = { type: 'dive', dungeon: 'test_cave' }

describe('entering a dungeon', () => {
  it('needs a guild and the dungeon’s rank', () => {
    expect(option(at({ age: 20 }), enterCave)).toMatchObject({ enabled: false, reason: 'Join a guild first' })
    expect(option(at({ age: 20, guild: member('D') }), { type: 'dive', dungeon: 'deep_vault' })).toMatchObject({ enabled: false, reason: 'Needs rank B' })
    expect(option(at({ age: 14, guild: member() }), enterCave)).toMatchObject({ enabled: false, reason: 'Too young · from age 15' })
  })
  it('starts after the last checkpoint', () => {
    expect(option(at({ ...strong, deepestFloor: { test_cave: 7 } }), enterCave)?.label).toBe('Enter Test Cave (floor 6 · best 7)')
  })
  it('spends three action points and resolves the first floor', () => {
    const r = act(at(strong), enterCave)
    expect(r.state.life.actionPoints).toBe(0)
    expect(r.state.life.dive).toEqual({ dungeonId: 'test_cave', floor: 1, loot: 5, xp: 15, items: [] })
    expect(r.logs[0]).toBe('Floor 1 cleared (+5 gold).')
  })
  it('rewards a new depth record with reputation', () => {
    const r = act(at(strong), enterCave)
    expect(r.state.life.deepestFloor.test_cave).toBe(1)
    expect(r.state.life.guild!.reputation).toBe(5)
  })
})

describe('during a dive', () => {
  const diving = at({ ...strong, jobs: [{ jobId: 'swordsman', level: 1 }], focusJob: 'swordsman', actionPoints: 0, dive: { dungeonId: 'test_cave', floor: 3, loot: 30, xp: 45, items: [] }, deepestFloor: { test_cave: 3 } })
  it('offers going deeper or retreating, even with no action points', () => {
    const opts = availableActions(diving, content)
    expect(opts.map((o) => o.action.type)).toEqual(['dive_deeper', 'dive_retreat'])
    expect(opts.every((o) => o.enabled)).toBe(true)
    expect(opts.map((o) => o.label)).toEqual(['Go deeper (floor 4, threat D)', 'Retreat with 30 gold'])
  })
  it('blocks the year', () => {
    expect(() => advanceYear(diving, content)).toThrow('advanceYear: finish the dive first')
  })
  it('banks loot and xp on retreat without spending action points', () => {
    const r = act({ ...diving, life: { ...diving.life, actionPoints: 2 } }, { type: 'dive_retreat' })
    expect(r.state.life.dive).toBeUndefined()
    expect(r.state.life.gold).toBe(30)
    expect(r.state.life.xp).toBe(45)
    expect(r.state.life.actionPoints).toBe(2)
    expect(r.logs[0]).toBe('You left Test Cave with 30 gold.')
  })
  it('banks on a forced retreat', () => {
    const s = at({ ...weak, gold: 0, dive: { dungeonId: 'test_cave', floor: 0, loot: 0, xp: 0, items: [] } }, { rngState: stateWhere((n) => n >= 20 && n <= 49) })
    const r = act(s, { type: 'dive_deeper' })
    expect(r.logs[0]).toBe('Floor 1: you were driven back.')
    expect(r.state.life.dive).toBeUndefined()
    expect(r.state.life.alive).toBe(true)
  })
  it('pauses at a boss and resolves its scripted fight', () => {
    const s = at({ ...strong, dive: { dungeonId: 'test_cave', floor: 4, loot: 0, xp: 0, items: [] }, deepestFloor: { test_cave: 4 } }, { rngState: stateWhere((n) => n >= 55) })
    expect(availableActions(s, content).map((o) => o.action.type)).toEqual(['boss_fight', 'boss_trick', 'dive_retreat'])
    const r = act(s, { type: 'boss_fight' })
    expect(r.logs).toContain('You defeated Cave Warden on floor 5!')
    expect(r.state.life.flags.boss_test_cave_5).toBe(true)
  })
  it('conquers the last floor', () => {
    const s = at({ ...strong, dive: { dungeonId: 'test_cave', floor: 9, loot: 0, xp: 0, items: [] }, deepestFloor: { test_cave: 9 } }, { rngState: stateWhere((n) => n > 5) })
    const r = act(s, { type: 'boss_trick' }, easy)
    expect(r.logs).toContain('You conquered Test Cave!')
    expect(r.state.life.flags).toMatchObject({ conquered_test_cave: true, conquered_any: true })
    expect(r.state.life.dive).toBeUndefined()
    expect(option(r.state, enterCave, easy)).toMatchObject({ enabled: false, reason: 'Already conquered' })
  })
})

describe('deadly floors', () => {
  const deep = { dungeonId: 'test_cave', floor: 5, loot: 10, xp: 0, items: [] }
  const deadly = stateWhere((n) => n < 70)
  it('Quiet Step turns a deadly result into a banked retreat', () => {
    const s = at({ ...weak, cheatSkill: 'quiet_step', dive: deep }, { rngState: deadly })
    const r = act(s, { type: 'dive_deeper' })
    expect(r.state.life).toMatchObject({ alive: true, dive: undefined, gold: s.life.gold + 10 })
  })
  it('Second Wind saves one death per life', () => {
    const s = at({ ...weak, skills: [{ skillId: 'second_wind', tier: 'unique' }], dive: deep }, { rngState: deadly })
    const r = act(s, { type: 'dive_deeper' })
    expect(r.state.life).toMatchObject({ alive: true, health: 10, dive: undefined })
    expect(r.state.life.flags.second_wind_used).toBe(true)
    expect(r.logs).toContain('Second Wind pulled you back from death.')
    const again = act({ ...r.state, life: { ...r.state.life, dive: deep }, rngState: deadly }, { type: 'dive_deeper' })
    expect(again.state.life).toMatchObject({ alive: false, deathCause: 'dungeon', dive: undefined })
  })
  it('kills without Second Wind', () => {
    const r = act(at({ ...weak, dive: deep }, { rngState: deadly }), { type: 'dive_deeper' })
    expect(r.state.life).toMatchObject({ alive: false, deathCause: 'dungeon', dive: undefined })
  })
})

it('is deterministic', () => {
  const s = at(strong, { rngState: 4242 })
  const run = () => {
    let x = act(s, enterCave).state
    x = act(x, { type: 'dive_deeper' }).state
    return x
  }
  expect(run()).toEqual(run())
})

