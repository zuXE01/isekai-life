import { describe, expect, it } from 'vitest'
import { availableActions, performAction, type Action } from '../../src/engine/actions'
import { combatPower, resolveFloor } from '../../src/engine/combat'
import { rngFromState, type Rng } from '../../src/engine/rng'
import type { GameState } from '../../src/engine/types'
import { makeContent, makeEvent, makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = makeContent({ events: [makeEvent({ id: 'e1' })] })
const cave = content.dungeons[0]
const guild = { guildId: 'adventurers', rank: 'F' as const, reputation: 0 }
const stub = (roll: number): Rng => ({ next: () => 0, int: (min) => min, d100: () => roll, chance: () => false, pickWeighted: (i) => i[0]?.item, state: () => 0 })
function stateWhere(pred: (n: number) => boolean): number {
  for (let s = 1; s < 100000; s++) if (pred(rngFromState(s).d100())) return s
  throw new Error('none')
}
const diving = (life: Parameters<typeof makeLife>[0], rngState: number): GameState =>
  makeState({ rngState, life: makeLife({ age: 20, guild, dive: { dungeonId: 'test_cave', floor: 1, loot: 5, xp: 0, items: [] }, ...life }) })
const deeper: Action = { type: 'dive_deeper' }

describe('the party in a dungeon', () => {
  it('adds the party bonus to floor power', () => {
    const solo = makeLife({ age: 20 })
    const roll = 10 - combatPower(solo, content) + 35
    expect(resolveFloor(solo, content, cave, 1, stub(roll)).kind).toBe('retreat')
    const withParty = { ...solo, people: [makePerson({ power: 40, inParty: true })] }
    expect(resolveFloor(withParty, content, cave, 1, stub(roll)).kind).toBe('clear')
  })
  it('grows each member by a cleared floor, power capped at 150', () => {
    const s = diving({ stats: { str: 100 }, people: [makePerson({ id: 'p1', inParty: true, power: 150, affinity: 50 }), makePerson({ id: 'p2', inParty: true, power: 20, affinity: 99 }), makePerson({ id: 'p3', power: 20, affinity: 10 })] }, stateWhere((n) => n >= 60))
    const r = performAction(s, content, deeper)
    expect(r.state.life.dive?.floor).toBe(2)
    expect(r.state.life.people.map((p) => [p.power, p.affinity])).toEqual([[150, 52], [21, 100], [20, 10]])
  })
  const party = [makePerson({ id: 'p1', name: 'Ash', inParty: true, affinity: 55 }), makePerson({ id: 'p2', name: 'Bree', inParty: true, affinity: 70 })]
  const weak = { stats: { str: 0, mag: 0, luk: 0 }, health: 80, happiness: 50 }
  const deadly = stateWhere((n) => n < 15)
  it('uses Second Wind first, and nobody dies', () => {
    const r = performAction(diving({ ...weak, people: party, skills: [{ skillId: 'second_wind', tier: 'common' }] }, deadly), content, deeper)
    expect(r.state.life.alive).toBe(true)
    expect(r.state.life.people.every((p) => p.alive)).toBe(true)
    expect(r.logs).toContain('Second Wind pulled you back from death.')
  })
  it('the closest companion falls in your place', () => {
    const r = performAction(diving({ ...weak, people: party, flags: { second_wind_used: true }, skills: [{ skillId: 'second_wind', tier: 'common' }] }, deadly), content, deeper)
    const life = r.state.life
    expect(life.alive).toBe(true)
    expect(life.health).toBe(10)
    expect(life.happiness).toBe(30)
    expect(life.dive).toBeUndefined()
    expect(life.gold).toBe(5)
    expect(life.people[1]).toMatchObject({ name: 'Bree', alive: false, inParty: false, diedAt: 20 })
    expect(life.people[0]).toMatchObject({ alive: true, inParty: true })
    expect(r.logs).toContain('Bree fell holding the line so you could escape.')
    expect(availableActions(r.state, content).some((o) => JSON.stringify(o.action) === JSON.stringify({ type: 'invite', person: 'p2' }))).toBe(false)
  })
  it('with nobody beside you, a deadly floor kills', () => {
    const r = performAction(diving(weak, deadly), content, deeper)
    expect(r.state.life.alive).toBe(false)
    expect(r.state.life.deathCause).toBe('dungeon')
  })
})
