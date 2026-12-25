import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keepers } from '../../src/content/keepers'
import { applyEffects } from '../../src/engine/effects'
import { choiceBlockReason, meetsRequires } from '../../src/engine/conditions'
import { finishLife } from '../../src/engine/death'
import { continueAsHeir } from '../../src/engine/heir'
import { keeperVisit, releasedHours, releaseHours, sellHour } from '../../src/engine/keepers'
import { fillNames, makePerson as rollPerson, partyBonus } from '../../src/engine/people'
import { resolveChoice } from '../../src/engine/resolve'
import { createRng } from '../../src/engine/rng'
import type { GameState, Life, Person } from '../../src/engine/types'
import { GameStateSchema } from '../../src/schemas/state'
import { makeContent, makeEvent, makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()
const rng = () => createRng(7)
const friend70 = makePerson({ id: 'p1', name: 'Ada', role: 'friend', affinity: 70, inParty: true, power: 40 })
const friend20 = makePerson({ id: 'p2', name: 'Bert', role: 'friend', affinity: 20 })
const sibling = makePerson({ id: 'p3', name: 'Cass', role: 'sibling', affinity: 90 })
const spouse = makePerson({ id: 'p4', name: 'Dot', role: 'spouse', affinity: 95 })
const child = makePerson({ id: 'p5', name: 'Eli', role: 'child', affinity: 95, bornAt: 5 })
const withPeople = (...people: Person[]) => makeLife({ age: 30, people })
const apply = (life: Life, effects: Parameters<typeof applyEffects>[1]) => applyEffects(life, effects, content, rng())
const world = (flags: Record<string, boolean> = {}, year = 0): GameState['world'] => ({ ...makeState().world, year, flags })
const allBut = (n: number, suffix: string) => Object.fromEntries(keepers.slice(n).map((k) => [`keeper_${k.itemId}_${suffix}`, true]))

describe('unwriting someone', () => {
  it('takes the closest friend, then a sibling, and never a spouse or child', () => {
    const gone = apply(withPeople(friend20, friend70, sibling, spouse, child), { unwrite: true }).life
    expect(gone.unwritten?.id).toBe('p1')
    expect(gone.people.map((p) => p.id)).toEqual(['p2', 'p3', 'p4', 'p5'])
    expect(partyBonus(gone)).toBe(0)
    expect(apply(withPeople(sibling, spouse), { unwrite: true }).life.unwritten?.id).toBe('p3')
    expect(apply(withPeople(spouse, child), { unwrite: true }).life.unwritten).toBeUndefined()
    expect(apply(withPeople({ ...friend70, alive: false }), { unwrite: true }).life.unwritten).toBeUndefined()
  })
  it('takes only one person at a time', () => {
    const gone = apply(withPeople(friend70, friend20), { unwrite: true }).life
    expect(apply(gone, { unwrite: true }).life).toMatchObject({ unwritten: { id: 'p1' }, people: [{ id: 'p2' }] })
  })
  it('brings them back closer, and out of the party', () => {
    const gone = apply(withPeople(friend70, friend20), { unwrite: true }).life
    const back = apply(gone, { rewrite: true })
    expect(back.life.people.find((p) => p.id === 'p1')).toMatchObject({ name: 'Ada', affinity: 90, inParty: false })
    expect(back.life.unwritten).toBeUndefined()
    expect(back.logs.join()).toContain('Ada')
    expect(apply(withPeople({ ...friend70, affinity: 95 }), { unwrite: true, rewrite: true }).life.people[0]!.affinity).toBe(100)
  })
  it('gives nobody new the missing person’s id', () => {
    const gone = apply(withPeople({ ...friend20, id: 'p1' }, { ...friend70, id: 'p2' }, { ...friend20, id: 'p3' }), { unwrite: true }).life
    const fresh = rollPerson(gone, content, rng(), 'friend')
    expect([...gone.people.map((p) => p.id), 'p2']).not.toContain(fresh.id)
  })
  it('names them on cards, or says someone', () => {
    expect(fillNames('{unwritten}', withPeople())).toBe('someone')
    expect(fillNames('{unwritten}', apply(withPeople(friend70), { unwrite: true }).life)).toBe('Ada')
  })
  it('survives a save and leaves no gap for an heir', () => {
    const life = apply(withPeople(friend70, spouse, child), { unwrite: true }).life
    const state = makeState({ life })
    expect(GameStateSchema.parse(JSON.parse(JSON.stringify(state))).life.unwritten?.name).toBe('Ada')
    const dead = finishLife({ ...state, life: { ...life, alive: false, deathCause: 'health' } }, content)
    const heir = continueAsHeir(dead, 'p5', content).life
    expect(heir.unwritten).toBeUndefined()
    expect(heir.people.map((p) => p.role)).toEqual(['parent', 'parent'])
  })
})

describe('hours', () => {
  it('counts only the hours that are free', () => {
    expect(releasedHours(world())).toBe(0)
    expect(releasedHours(world({ keeper_world_sword_gone: true, keeper_world_bow_sold: true, keeper_world_bow_known: true }))).toBe(1)
  })
  it('releases more, and never more than there are', () => {
    expect(releasedHours(releaseHours(world(), 2, rng()))).toBe(2)
    expect(releasedHours(releaseHours(world(allBut(1, 'gone')), 2, rng()))).toBe(30)
  })
  it('frees everything on the shelf first', () => {
    const freed = releaseHours(world({ keeper_world_bow_sold: true, keeper_world_wand_sold: true }), 2, rng())
    expect(releasedHours(freed)).toBe(4)
    expect(Object.entries(freed.flags).filter(([k, v]) => k.endsWith('_sold') && v)).toEqual([])
  })
  it('can be released by a card', () => {
    const c = makeContent({ events: [makeEvent({ id: 'free', choices: [{ label: 'Go', outcomes: [{ chance: 1, effects: { releaseHours: 2 } }] }] })] })
    expect(releasedHours(resolveChoice(makeState({ pending: ['free'] }), c, 0).state.world)).toBe(2)
  })
  it('sells one Keeper, but not the one at your door', () => {
    const two = world(allBut(2, 'gone'))
    const [first, second] = keepers
    const sold = sellHour(makeState({ world: two, pending: [`keeper_${first!.itemId}_again`] }), rng())
    expect(sold.world.flags[`keeper_${second!.itemId}_sold`]).toBe(true)
    expect(sold.world.flags[`keeper_${first!.itemId}_sold`]).toBeFalsy()
    expect(sold.news.at(-1)?.text).toBe('Sold: one hour, one careful owner.')
    const none = makeState({ world: world(allBut(0, 'sold')) })
    expect(sellHour(none, rng())).toBe(none)
  })
  it('never lets you meet a Keeper whose hour was sold', () => {
    const due = Array.from({ length: 400 }, (_, i) => makeLife({ id: 'due' + i, age: 60 })).filter((life) => keeperVisit(makeState({ life })))
    expect(due.length).toBeGreaterThan(0)
    for (const life of due) expect(keeperVisit(makeState({ life, world: world(allBut(0, 'sold')) }))).toBeUndefined()
  })
})

describe('small card rules', () => {
  const choice = { label: 'x', outcomes: [{ chance: 1, effects: {} }] }
  it('accepts any one of several kinds of person', () => {
    const req = { anyRole: ['friend' as const, 'sibling' as const] }
    expect(meetsRequires(withPeople(sibling), req, content)).toBe(true)
    expect(meetsRequires(withPeople(spouse), req, content)).toBe(false)
  })
  it('says in its own words why a choice is locked, and knows the world', () => {
    const key = { ...choice, requires: { worldFlag: ['tenant_bargained'] }, locked: "Needs the Tenant's key" }
    expect(choiceBlockReason(makeLife(), key, content, world())).toBe("Needs the Tenant's key")
    expect(choiceBlockReason(makeLife(), key, content, world({ tenant_bargained: true }))).toBeNull()
    const c = makeContent({ events: [makeEvent({ id: 'door', choices: [key] })] })
    expect(() => resolveChoice(makeState({ pending: ['door'] }), c, 0)).toThrow("Needs the Tenant's key")
    expect(() => resolveChoice(makeState({ pending: ['door'], world: world({ tenant_bargained: true }) }), c, 0)).not.toThrow()
  })
  it('charges the ageless health instead of years, but never their life', () => {
    const cost = { yearsLost: 10, agelessHealth: 30 }
    expect(apply(makeLife({ health: 80 }), cost).life).toMatchObject({ health: 80, flags: { shortened: 10 } })
    const slime = (health: number) => apply(makeLife({ health, flags: { demon_sovereign: true } }), cost).life
    expect(slime(80)).toMatchObject({ health: 50 })
    expect(slime(80).flags.shortened).toBeUndefined()
    expect(slime(12).health).toBe(1)
    expect(fillNames('{toll:10}', makeLife(), content)).toBe('ten years')
    expect(fillNames('{toll:10}', makeLife({ flags: { demon_sovereign: true } }), content)).toBe('30 health')
  })
  it('can add a line that depends on an earlier choice', () => {
    const life = makeLife({ arcs: [{ id: 'a', beat: 1, nextAt: 0, branch: { way: 'kind' } }] })
    expect(fillNames('Hello.{if:a.way=kind| Again.}{if:a.way=rude| Oh.}', life)).toBe('Hello. Again.')
  })
})
