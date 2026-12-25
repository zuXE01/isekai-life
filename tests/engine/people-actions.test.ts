import { describe, expect, it } from 'vitest'
import { availableActions, performAction, type Action } from '../../src/engine/actions'
import { personAge } from '../../src/engine/people'
import { rngFromState } from '../../src/engine/rng'
import type { GameState, Person } from '../../src/engine/types'
import { makeContent, makeEvent, makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = makeContent({
  events: [makeEvent({ id: 'e1' })],
  races: [
    { id: 'human', name: 'Human', family: 'kin', lifespan: 75, raceLevels: 0, statMods: {}, weight: 10 },
    { id: 'elf', name: 'Elf', family: 'kin', lifespan: 400, raceLevels: 0, statMods: {}, weight: 1 },
  ],
})
const at = (life: Parameters<typeof makeLife>[0], extra: Partial<GameState> = {}) => makeState({ life: makeLife({ age: 20, ...life }), ...extra })
const option = (s: GameState, a: Action) => availableActions(s, content).find((o) => JSON.stringify(o.action) === JSON.stringify(a))
const act = (s: GameState, a: Action) => performAction(s, content, a)
/** An rngState whose first draw passes pred (d100 for checks, next() for chance). */
const d100Where = (pred: (n: number) => boolean) => {
  for (let s = 1; s < 100000; s++) if (pred(rngFromState(s).d100())) return s
  throw new Error('none')
}
const nextWhere = (pred: (n: number) => boolean) => {
  for (let s = 1; s < 100000; s++) if (pred(rngFromState(s).next())) return s
  throw new Error('none')
}
const friend = (o: Partial<Person> = {}) => makePerson({ id: 'p1', name: 'Wren', role: 'friend', bornAt: 0, affinity: 50, ...o })

describe('meeting people', () => {
  it('is too early at 5 and adds a friend near your age at 6', () => {
    expect(option(at({ age: 5 }), { type: 'meet' })).toMatchObject({ enabled: false, reason: 'Too young · from age 6' })
    const r = act(at({ age: 6 }), { type: 'meet' })
    const p = r.state.life.people[0]
    expect(p).toMatchObject({ id: 'p1', role: 'friend', affinity: 30, alive: true })
    expect(Math.abs(personAge(r.state.life, p) - 6)).toBeLessThanOrEqual(3)
    expect(r.state.life.actionPoints).toBe(2)
    expect(r.logs).toEqual([`You met ${p.name}.`])
  })
  it('stops at 12 friends, rivals and lovers', () => {
    const people = Array.from({ length: 12 }, (_, i) => friend({ id: `p${i + 1}`, affinity: 0 }))
    expect(option(at({ people }), { type: 'meet' })).toMatchObject({ enabled: false, reason: 'Too many friends to keep up with' })
  })
})

describe('talk and gifts', () => {
  it('talk raises affinity by 3–8 and gifts by 8–15 for 20 gold', () => {
    const t = act(at({ people: [friend()] }), { type: 'talk', person: 'p1' })
    expect(t.state.life.people[0].affinity).toBeGreaterThanOrEqual(53)
    expect(t.state.life.people[0].affinity).toBeLessThanOrEqual(58)
    const g = act(at({ gold: 25, people: [friend()] }), { type: 'gift', person: 'p1' })
    expect(g.state.life.gold).toBe(5)
    expect(g.state.life.people[0].affinity).toBeGreaterThanOrEqual(58)
    expect(g.state.life.people[0].affinity).toBeLessThanOrEqual(65)
    expect(option(at({ gold: 19, people: [friend()] }), { type: 'gift', person: 'p1' })).toMatchObject({ enabled: false, reason: 'Not enough gold' })
  })
  it('labels talk with role and affinity, and skips the dead', () => {
    const s = at({ people: [friend(), friend({ id: 'p2', name: 'Gone', alive: false })] })
    expect(option(s, { type: 'talk', person: 'p1' })?.label).toBe('Talk with Wren (friend, 50)')
    expect(option(s, { type: 'talk', person: 'p2' })).toBeUndefined()
  })
})

describe('romance', () => {
  it('confess needs affinity 50 and is only offered for friends', () => {
    expect(option(at({ people: [friend({ affinity: 49 })] }), { type: 'confess', person: 'p1' })).toMatchObject({ enabled: false, reason: 'Not close enough' })
    expect(option(at({ people: [friend({ role: 'lover' })] }), { type: 'confess', person: 'p1' })).toBeUndefined()
    expect(option(at({ age: 15, people: [friend()] }), { type: 'confess', person: 'p1' })).toMatchObject({ enabled: false, reason: 'Too young · from age 16' })
  })
  it('a yes makes a lover; a no costs 15 affinity', () => {
    const yes = act(at({ stats: { cha: 100 }, people: [friend()] }, { rngState: d100Where((n) => n > 50 && n < 96) }), { type: 'confess', person: 'p1' })
    expect(yes.state.life.people[0]).toMatchObject({ role: 'lover', affinity: 60 })
    expect(yes.logs).toEqual(['Wren said yes.'])
    const no = act(at({ stats: { cha: 0 }, people: [friend()] }, { rngState: d100Where((n) => n > 5 && n < 20) }), { type: 'confess', person: 'p1' })
    expect(no.state.life.people[0]).toMatchObject({ role: 'friend', affinity: 35 })
    expect(no.logs).toEqual(['Wren let you down gently.'])
  })
  it('no confessing while a lover lives', () => {
    const s = at({ people: [friend({ role: 'lover' }), friend({ id: 'p2', name: 'Ash' })] })
    expect(option(s, { type: 'confess', person: 'p2' })).toBeUndefined()
  })
  it('marry needs 100 gold and affinity 70, then sets spouse and the married flag', () => {
    const lover = friend({ role: 'lover', affinity: 70 })
    expect(option(at({ gold: 99, people: [lover] }), { type: 'marry', person: 'p1' })).toMatchObject({ enabled: false, reason: 'Not enough gold' })
    expect(option(at({ gold: 100, people: [{ ...lover, affinity: 69 }] }), { type: 'marry', person: 'p1' })).toMatchObject({ enabled: false, reason: 'Not close enough' })
    const r = act(at({ gold: 150, people: [lover] }), { type: 'marry', person: 'p1' })
    expect(r.state.life.people[0]).toMatchObject({ role: 'spouse', affinity: 80 })
    expect(r.state.life.gold).toBe(50)
    expect(r.state.life.flags.married).toBe(true)
    expect(r.logs).toEqual(['You married Wren.'])
  })
  it('after losing a spouse, family is gone and a new romance is possible', () => {
    const widowed = at({ gold: 200, stats: { cha: 100 }, people: [friend({ role: 'spouse', alive: false }), friend({ id: 'p2', name: 'Ash', affinity: 75 })] }, { rngState: d100Where((n) => n > 50 && n < 96) })
    expect(option(widowed, { type: 'family' })).toBeUndefined()
    const yes = act(widowed, { type: 'confess', person: 'p2' })
    expect(yes.state.life.people[1].role).toBe('lover')
    const wed = act({ ...yes.state, life: { ...yes.state.life, actionPoints: 3 } }, { type: 'marry', person: 'p2' })
    expect(wed.state.life.people[1].role).toBe('spouse')
  })
})

describe('starting a family', () => {
  const spouse = friend({ role: 'spouse', affinity: 80, raceId: 'elf' })
  it('a child joins on a good year, of your race or your spouse’s', () => {
    const r = act(at({ people: [spouse] }, { rngState: nextWhere((n) => n < 0.5) }), { type: 'family' })
    const kid = r.state.life.people[1]
    expect(kid).toMatchObject({ role: 'child', bornAt: 20, affinity: 60, alive: true })
    expect(['human', 'elf']).toContain(kid.raceId)
    expect(r.logs).toEqual([`A child joined your family: ${kid.name}.`])
  })
  it('some years nothing happens', () => {
    const r = act(at({ people: [spouse] }, { rngState: nextWhere((n) => n >= 0.5) }), { type: 'family' })
    expect(r.state.life.people).toHaveLength(1)
    expect(r.logs).toEqual(['Not this year.'])
  })
  it('respects the fertile window of each partner’s race', () => {
    expect(option(at({ age: 46, people: [spouse] }), { type: 'family' })).toMatchObject({ enabled: false, reason: 'Too old' })
    expect(option(at({ age: 17, people: [spouse] }), { type: 'family' })).toMatchObject({ enabled: false, reason: 'Too young · from age 18' })
    expect(option(at({ age: 30, people: [{ ...spouse, raceId: 'human', bornAt: -20 }] }), { type: 'family' })).toMatchObject({ enabled: false, reason: 'Too old' })
  })
})

describe('the party', () => {
  it('invite needs affinity 40, age 15 and room; dismiss is free', () => {
    expect(option(at({ people: [friend({ affinity: 39 })] }), { type: 'invite', person: 'p1' })).toMatchObject({ enabled: false, reason: 'Not close enough' })
    expect(option(at({ people: [friend({ bornAt: 10 })] }), { type: 'invite', person: 'p1' })).toBeUndefined()
    expect(option(at({ people: [friend({ role: 'rival' })] }), { type: 'invite', person: 'p1' })).toBeUndefined()
    const full = [1, 2, 3].map((i) => friend({ id: `p${i}`, inParty: true })).concat(friend({ id: 'p4' }))
    expect(option(at({ people: full }), { type: 'invite', person: 'p4' })).toMatchObject({ enabled: false, reason: 'Party is full' })
    const joined = act(at({ people: [friend()] }), { type: 'invite', person: 'p1' })
    expect(joined.state.life.people[0].inParty).toBe(true)
    expect(joined.logs).toEqual(['Wren joined your party.'])
    const left = act({ ...joined.state, life: { ...joined.state.life, actionPoints: 0 } }, { type: 'dismiss', person: 'p1' })
    expect(left.state.life.people[0].inParty).toBe(false)
    expect(left.state.life.actionPoints).toBe(0)
  })
  it('none of these exist during a dive', () => {
    const s = at({ people: [friend({ inParty: true })], dive: { dungeonId: 'test_cave', floor: 1, loot: 5, xp: 0, items: [] } })
    expect(availableActions(s, content).map((o) => o.action.type)).toEqual(['dive_deeper', 'dive_retreat'])
  })
})
