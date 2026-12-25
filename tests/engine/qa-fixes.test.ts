import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { pickEnding } from '../../src/engine/death'
import { eligibleEvents } from '../../src/engine/events'
import { resolveChoice } from '../../src/engine/resolve'
import { couldKill } from '../../src/engine/risk'
import type { Action } from '../../src/engine/actions'
import type { Life, Person } from '../../src/engine/types'
import { makeLife, makeState } from '../helpers/fixtures'

const content = loadContent()
const person = (over: Partial<Person> = {}): Person => ({
  id: 'p1', name: 'Wren', sex: 'f', raceId: 'human', role: 'lover', bornAt: 0, affinity: 60, alive: true, power: 20, health: 100,
  inParty: false, traits: [], ambition: null, remembers: [], debt: 0, regard: 60, ...over,
})
const card = (id: string) => content.eventsById.get(id)!
const offered = (life: Life) => eligibleEvents(makeState({ life }), content).map((event) => event.id)
const answer = (id: string, choice: number, life: Life) => resolveChoice(makeState({ life, pending: [id] }), content, choice)
const labelOf = (life: Life, type: Action['type']) => availableActions(makeState({ life }), content).find((o) => o.action.type === type)?.label

describe('choices that can kill', () => {
  it('knows which ones they are', () => {
    const healthy = makeLife({ age: 60, health: 100 })
    expect(couldKill(healthy, card('elder_last_adventure').choices[0]!, content)).toBe(true)
    expect(couldKill(healthy, card('elder_last_adventure').choices[1]!, content)).toBe(false)
    expect(couldKill(healthy, card('adult_dungeon_third_floor').choices[0]!, content)).toBe(true)
  })
  it('counts a wound you are too weak to survive', () => {
    const wound = { label: 'Jump', outcomes: [{ chance: 1, effects: { health: -20 } }] }
    expect(couldKill(makeLife({ health: 21 }), wound, content)).toBe(false)
    expect(couldKill(makeLife({ health: 20 }), wound, content)).toBe(true)
  })
})

describe('weddings on cards', () => {
  const life = (people: Person[]) => makeLife({ age: 25, flags: { had_crush: true }, people })
  it.each(['adult_romance_proposal', 'society_marriage_up'])('%s marries the person you love', (id) => {
    const { state } = answer(id, 0, life([person()]))
    expect(state.life.people[0]!.role).toBe('spouse')
    expect(state.life.flags.married).toBe(true)
  })
  it.each(['adult_romance_proposal', 'society_marriage_up'])('%s needs a grown lover', (id) => {
    expect(offered(life([person()]))).toContain(id)
    expect(offered(life([]))).not.toContain(id)
    expect(offered(life([person({ bornAt: 8 })]))).not.toContain(id)
  })
})

describe('buying a title', () => {
  it('is only offered to people it can raise', () => {
    expect(offered(makeLife({ age: 30, class: 'merchant' }))).toContain('society_bought_title')
    expect(offered(makeLife({ age: 30, class: 'noble' }))).not.toContain('society_bought_title')
    expect(offered(makeLife({ age: 30, class: 'noble', people: [person()] }))).not.toContain('society_marriage_up')
  })
})

describe('endings', () => {
  const end = (extra: Partial<Life>, state = {}) => {
    const life = makeLife({ age: 50, alive: false, ...extra } as Partial<Life>)
    return pickEnding(life, content, makeState({ life, ...state })).id
  }
  it('a violent or sick death outranks once buying the inn', () => {
    const flags = { ending_tavern_keeper: true }
    expect(end({ flags, deathCause: 'dungeon' })).toBe('claimed_by_the_dungeon')
    expect(end({ flags, deathCause: 'duel' })).toBe('slain_in_a_duel')
    expect(end({ flags, deathCause: 'illness' })).toBe('taken_by_the_cough')
    expect(end({ flags, deathCause: 'old_age' })).toBe('tavern_keeper')
  })
  it('only credits you with your own deeds', () => {
    const base = makeState()
    const world = (by: string, year: number) => ({ world: { ...base.world, year: 300, flags: { remembered_deed: true },
      deeds: [{ id: 'remembered_deed', text: 'Founded the marsh race.', by, generation: 1, year }] } })
    expect(end({ deathCause: 'health' }, world('Test', 280))).toBe('the_one_who_was_remembered')
    expect(end({ deathCause: 'health' }, world('Someone Else', 280))).toBe('ordinary_life')
    expect(end({ deathCause: 'health' }, world('Test', 100))).toBe('ordinary_life')
  })
})

describe('selling what you own', () => {
  const golden = (extra: Partial<Life>) => makeLife({ age: 30, gold: 5000, skills: [{ skillId: 'golden_touch', tier: 'rare' }], ...extra } as Partial<Life>)
  it('never pays more for a home than it cost', () => {
    const base = makeState()
    for (const property of content.properties.filter((entry) => !entry.minClass)) {
      const life = golden({ kingdom: property.kingdom, standing: { [property.kingdom]: 60 } })
      const start = makeState({ life, world: { ...base.world, flags: { [`city_${property.kingdom}`]: true } } })
      const bought = performAction(start, content, { type: 'buy_property', property: property.id }).state
      const sold = performAction(bought, content, { type: 'sell_property', uid: 'h1' }).state
      expect(sold.life.gold, property.id).toBeLessThanOrEqual(start.life.gold)
    }
  })
  it('never makes growing and selling a business pay by itself', () => {
    for (const business of content.businesses) for (const level of [1, 5]) {
      const life = golden({ gold: 0, businesses: [{ uid: 'h1', businessId: business.id, level, years: 0 }] })
      const sold = performAction(makeState({ life }), content, { type: 'sell_business', uid: 'h1' }).state.life
      expect(sold.gold).toBeGreaterThan(0)
      expect(sold.gold).toBeLessThanOrEqual(business.startCost)
    }
  })
  it('says the amount you really get', () => {
    const life = golden({ gold: 0, businesses: [{ uid: 'h1', businessId: 'tavern', level: 2, years: 0 }] })
    const { state, logs } = performAction(makeState({ life }), content, { type: 'sell_business', uid: 'h1' })
    expect(logs.join(' ')).toContain(`for ${state.life.gold} gold`)
    expect(labelOf(life, 'sell_business')).toContain(`(${state.life.gold} gold)`)
  })
})
