import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { STAIR } from '../../src/content/stair'
import { availableActions, checkpoint, performAction, type Action } from '../../src/engine/actions'
import { combatPower, diveRisk, floorDanger, resolveFloor } from '../../src/engine/combat'
import { meetsRequires } from '../../src/engine/conditions'
import { startFloor } from '../../src/engine/stair'
import type { Rng } from '../../src/engine/rng'
import type { GameState, Life } from '../../src/engine/types'
import { worldDangerMod } from '../../src/engine/world'
import { advanceYear } from '../../src/engine/year'
import { continueAsHeir } from '../../src/engine/heir'
import { finishLife } from '../../src/engine/death'
import { makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()
const stair = content.dungeons.find((d) => d.id === STAIR)!
const enter: Action = { type: 'dive', dungeon: STAIR }
const at = (flags: Record<string, boolean> = {}, life: Partial<Life> = {}, extra: Partial<GameState> = {}) =>
  makeState({ life: makeLife({ age: 30, health: 100, vocation: undefined, ...life }), ...extra, world: { ...makeState().world, flags } })
const option = (state: GameState) => availableActions(state, content).find((o) => o.action.type === 'dive' && o.action.dungeon === STAIR)
/** Someone who cannot fail, whatever the floor. */
const mighty = { raceLevels: 900 }
const known = { stair_known: true }
const diving = (floor: number, flags = {}, life: Partial<Life> = mighty) =>
  at({ ...known, ...flags }, { ...life, dive: { dungeonId: STAIR, floor, loot: 0, xp: 0, items: [] } })
const deeper = (state: GameState) => performAction(state, content, { type: 'dive_deeper' })

describe('the Endless Stair', () => {
  it('grows more dangerous on every floor, for ever', () => {
    expect(floorDanger(stair, 1)).toBe(27)
    expect(floorDanger(stair, 100)).toBe(185)
    expect(floorDanger(stair, 1000)).toBe(1625)
  })
  it('is untouched by wars and demon lords', () => {
    const world = { ...makeState().world, flags: Object.fromEntries(content.kingdoms.flatMap((k) => [['war_' + k.id, true], ['lord_' + k.id, true]])),
      events: content.worldEvents.filter((e) => e.dangerMod && e.kingdoms === 'all').map((e) => ({ id: e.id, start: 0, end: 9 })) }
    expect(worldDangerMod(makeLife(), world, content, stair.kingdom)).toBe(1)
  })
  it('pays no more for floors below twenty', () => {
    const rng = { d100: () => 100, int: (a: number) => a } as unknown as Rng
    const clear = (floor: number) => resolveFloor(makeLife(mighty), content, stair, floor, rng)
    expect(clear(80)).toEqual(clear(20))
    expect(clear(20)).toMatchObject({ kind: 'clear', gold: 20, xp: 300 })
  })
  it('stays hidden until someone has heard of it', () => {
    expect(option(at())).toBeUndefined()
    expect(option(at(known))).toMatchObject({ enabled: true, label: 'Go down the Endless Stair (from floor 1)' })
  })
  it('needs no guild, but no children either', () => {
    expect(option(at(known, { guild: undefined, kingdom: 'mistral' }))?.enabled).toBe(true)
    expect(option(at(known, { age: 15 }))).toMatchObject({ enabled: false, reason: 'From age 16' })
  })
  it.each(['stair_rumoured', 'mystery_clue'])('is known the year after %s', (flag) => {
    expect(advanceYear(at({ [flag]: true }), content).world.flags.stair_known).toBe(true)
    expect(advanceYear(at(), content).world.flags.stair_known).toBeFalsy()
  })
  it('lets cards ask for an age', () => {
    expect(meetsRequires(makeLife({ age: 17 }), { minAge: 18 }, content)).toBe(false)
    expect(meetsRequires(makeLife({ age: 18 }), { minAge: 18 }, content)).toBe(true)
  })
})

describe('landings', () => {
  it('starts from the deepest landing any life reached', () => {
    const world = at({ ...known, stair_landing_10: true, stair_landing_50: true, stair_landing_100: true }).world
    expect(startFloor(makeLife(), world, STAIR)).toBe(100)
    expect(startFloor(makeLife(), at(known).world, STAIR)).toBe(0)
    const life = makeLife({ deepestFloor: { mossgrave_hollow: 7 } })
    expect(startFloor(life, world, 'mossgrave_hollow')).toBe(checkpoint(7))
    expect(option(at({ ...known, stair_landing_50: true }))?.label).toBe('Go down the Endless Stair (from floor 51)')
    const entered = performAction(at({ ...known, stair_landing_50: true }, mighty), content, enter).state
    expect(entered.life.dive?.floor).toBe(51)
  })
  it('still lets a weaker life start from the top', () => {
    const state = at({ ...known, stair_landing_50: true }, mighty)
    const ways = availableActions(state, content).filter((o) => o.action.type === 'dive' && o.action.dungeon === STAIR)
    expect(ways.map((o) => o.label)).toEqual(['Go down the Endless Stair (from floor 51)', 'Go down the Endless Stair (from the top)'])
    expect(performAction(state, content, ways[1]!.action).state.life.dive?.floor).toBe(1)
    const weak = performAction(at({ ...known, stair_landing_50: true }, { raceLevels: -900 }), content, ways[1]!.action).state
    expect(weak.life.finalMoment).toBe('The Endless Stair · Floor 1')
  })
  it('says when a landing is almost certain death', () => {
    const danger = floorDanger(stair, 51)
    const power = (extra: number) => ({ raceLevels: danger - combatPower(makeLife({ age: 30, raceLevels: 0 }), content, 'expedition') + extra })
    expect(diveRisk(makeLife({ age: 30, ...power(-71) }), content, stair, 51)).toBe(true)
    expect(diveRisk(makeLife({ age: 30, ...power(-69) }), content, stair, 51)).toBe(false)
  })
  it('warns inside the climb too', () => {
    const label = (life: Partial<Life>) => availableActions(diving(50, {}, life), content)[0]!.label
    expect(label({ raceLevels: -900 })).toContain('You will almost certainly die')
    expect(label(mighty)).not.toContain('die')
  })
  it('keeps the landing when you die on the next floor', () => {
    const rested = deeper(diving(49))
    expect(rested.state.world.flags.stair_landing_50).toBe(true)
    expect(rested.logs).toContain('You rest on the landing. Whoever comes next can start from here.')
    const child = makePerson({ id: 'kid', role: 'child', bornAt: 10 })
    const doomed = { ...rested.state, life: { ...rested.state.life, raceLevels: -900, people: [child] } }
    const dead = deeper(doomed).state
    expect(dead.life).toMatchObject({ alive: false, finalMoment: 'The Endless Stair · Floor 51' })
    const heir = continueAsHeir(finishLife(dead, content), 'kid', content)
    expect(startFloor(heir.life, heir.world, STAIR)).toBe(50)
  })
  it('opens the Void at floor 100, once', () => {
    expect(deeper(diving(98)).state.world.flags.void_open).toBeFalsy()
    const opened = deeper(diving(99))
    expect(opened.state.world.flags.void_open).toBe(true)
    expect(opened.state.world.deeds.map((d) => d.id)).toEqual(['void_open'])
    expect(opened.logs).toContain('There is a door at the bottom. It opens onto your own street.')
    const on = deeper(opened.state)
    expect(on.state.life.dive?.floor).toBe(101)
    expect(deeper(diving(99, { void_open: true })).state.world.deeds).toEqual([])
  })
  it('never wakes magic, or its extra floors would leave few people without any', () => {
    const springs = (id: string, floor: number) => Array.from({ length: 400 }, (_, i) => performAction(
      { ...at(known, { ...mighty, magic: { awakened: false, knownSchools: [], awakenRolls: 0 }, dive: { dungeonId: id, floor, loot: 0, xp: 0, items: [] } }), rngState: i * 7919 + 1 }, content, { type: 'dive_deeper' })
      .state.pending.includes('magic_spring')).filter(Boolean).length
    expect(springs('mossgrave_hollow', 1)).toBeGreaterThan(0)
    expect(springs(STAIR, 1)).toBe(0)
  })
  it('sets no landing in other dungeons', () => {
    const cave = at({}, { ...mighty, flags: { boss_mossgrave_hollow_10: true }, dive: { dungeonId: 'mossgrave_hollow', floor: 9, loot: 0, xp: 0, items: [] } })
    expect(Object.keys(deeper(cave).state.world.flags)).toEqual([])
  })
})
