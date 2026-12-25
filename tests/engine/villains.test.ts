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
import { advanceWorld } from '../../src/engine/world'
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

const arcIds = ['ashen_king', 'unsigner', 'auctioneer']
const arc = (id: string) => content.arcs.find((a) => a.id === id)!
/** A strong life part way through a villain's story. */
const inStory = (id: string, beat: number, branch: Record<string, string> = {}, life: Partial<Life> = {}, flags: Record<string, boolean> = {}) => makeState({
  life: makeLife({ age: 40, health: 100, gold: 3000, vocation: undefined, raceLevels: 900, stats: { str: 100, mag: 100, cha: 100, luk: 100, kar: 0 },
    people: [friend70], arcs: [{ id, beat: beat - 1, nextAt: 40, branch }], ...life }),
  world: world(flags), pending: [`${id}_${beat}`],
})
/** Take a choice by its label, retrying the dice until the wanted branch comes up. */
function take(state: GameState, label: string, good = true): GameState {
  const event = content.eventsById.get(state.pending[0]!)!
  const index = event.choices.findIndex((c) => c.label.startsWith(label))
  const choice = event.choices[index]
  if (!choice) throw new Error(`${event.id} has no choice "${label}"`)
  for (let i = 1; i < 400; i++) {
    const r = resolveChoice({ ...state, rngState: i * 7919 }, content, index)
    const want = (good ? choice.success : choice.failure)?.log
    if (!choice.success || r.logs[0] === fillNames(want!, state.life, content)) return r.state
  }
  throw new Error('never happened')
}
const story = (state: GameState, id: string) => state.life.arcs.find((a) => a.id === id)!
const blocked = (state: GameState, label: string) => {
  const choice = content.eventsById.get(state.pending[0]!)!.choices.find((c) => c.label.startsWith(label))!
  return choiceBlockReason(state.life, choice, content, state.world)
}

describe('every villain', () => {
  it.each(arcIds)('%s starts at 18 once the Stair is known, and never again after it is done', (id) => {
    const ready = (age: number, flags: Record<string, boolean>) =>
      meetsRequires(makeLife({ age, people: [friend70] }), arc(id).trigger.requires, content, makeState({ world: world(flags) }))
    expect(arc(id)).toMatchObject({ kind: 'villain', beats: [1, 2, 3].map((n) => ({ event: `${id}_${n}` })) })
    expect(ready(18, { stair_known: true })).toBe(true)
    expect(ready(17, { stair_known: true })).toBe(false)
    expect(ready(40, {})).toBe(false)
    expect(ready(40, { stair_known: true, [`${id}_done`]: true })).toBe(false)
  })
  it.each(arcIds)('%s always moves on or ends, whatever you choose', (id) => {
    for (const beat of [1, 2, 3]) {
      const event = content.eventsById.get(`${id}_${beat}`)!
      for (const choice of event.choices) for (const effects of [choice.success?.effects, choice.failure?.effects, ...(choice.outcomes ?? []).map((o) => o.effects)]) {
        if (!effects) continue
        expect(beat === 3 ? effects.arc?.end : effects.arc?.advance ?? effects.arc?.end, `${event.id}: ${choice.label}`).toBe(id)
      }
    }
  })
})

describe('the Ashen King', () => {
  it('remembers how you met', () => {
    const text = (way: string) => { const s = inStory('ashen_king', 2, { way }); return fillNames(content.eventsById.get('ashen_king_2')!.text, s.life) }
    expect(new Set([text('held'), text('asked'), text('neither')]).size).toBe(3)
  })
  it('can be beaten for good', () => {
    const won = take(inStory('ashen_king', 3), 'Fight him')
    expect(won.world.flags).toMatchObject({ ashen_king_done: true })
    expect(won.world.flags.ashen_king_mercy).toBeFalsy()
    expect(story(won, 'ashen_king').ended).toBe(true)
  })
  it('can be sat with, once he trusts you', () => {
    expect(blocked(inStory('ashen_king', 3), 'Sit with him')).toBe('Needs his trust')
    const trusted = take(inStory('ashen_king', 2), 'Ask about the town')
    const end = { ...trusted, pending: ['ashen_king_3'] }
    expect(take(end, 'Sit with him').world.flags).toMatchObject({ ashen_king_done: true, ashen_king_mercy: true })
    expect(take(inStory('ashen_king', 3, { talk: 'asked' }, { stats: { str: 0, mag: 0, cha: 0, luk: 0, kar: 0 } }), 'Sit with him', false).world.flags.ashen_king_done).toBeFalsy()
  })
  it('waits for a later life if you walk away', () => {
    const left = take(inStory('ashen_king', 3), 'Walk away')
    expect(left.world.flags).toEqual({})
    expect(story(left, 'ashen_king').ended).toBe(true)
  })
  it('agrees with the old guild card', () => {
    expect(content.eventsById.get('adult_demon_expedition')!.choices[0]!.success!.log).toContain('By spring he was back.')
  })
})

describe('the Unsigner', () => {
  const missing = { unwritten: friend70, people: [friend20] }
  it('needs a friend or sibling to cross out', () => {
    const ready = (people: Person[]) => meetsRequires(makeLife({ age: 40, people }), arc('unsigner').trigger.requires, content, makeState({ world: world({ stair_known: true }) }))
    expect(ready([sibling])).toBe(true)
    expect(ready([spouse, child])).toBe(false)
  })
  it.each(['Keep the plate', 'Put it away'])('takes one person away: %s', (label) => {
    const after = take(inStory('unsigner', 1, {}, { people: [friend70, friend20, spouse] }), label)
    expect(after.life.unwritten?.id).toBe('p1')
    expect(after.life.people.map((p) => p.id)).toEqual(['p2', 'p4'])
  })
  it('remembers whose plate it was if you keep it', () => {
    const kept = take(inStory('unsigner', 1), 'Keep the plate')
    expect(kept.life.memories.at(-1)?.text).toContain('Ada')
    expect(blocked({ ...kept, pending: ['unsigner_3'] }, 'Read the name off the plate')).toBeNull()
    expect(blocked(inStory('unsigner', 3, {}, missing), 'Read the name off the plate')).toBe('Needs the plate you put away')
  })
  it.each(['Write their name from memory', 'Sign your own name'])('gives them back: %s', (label) => {
    const back = take(inStory('unsigner', 3, {}, missing), label)
    expect(back.life.people.map((p) => p.name)).toContain('Ada')
    expect(back.life.unwritten).toBeUndefined()
    expect(back.world.flags.unsigner_done).toBe(true)
  })
  it('charges ten years for your own name, or health if you are ageless', () => {
    const sign = (life: Partial<Life>) => take(inStory('unsigner', 3, {}, { ...missing, ...life }), 'Sign your own name').life
    expect(sign({}).flags.shortened).toBe(10)
    expect(sign({ flags: { demon_sovereign: true } }).health).toBe(70)
  })
  it('leaves them gone if you put the pen down', () => {
    const down = take(inStory('unsigner', 3, {}, missing), 'Put the pen down')
    expect(down.life.unwritten?.name).toBe('Ada')
    expect(down.world.flags.unsigner_done).toBeFalsy()
  })
})

describe('the Pale Auctioneer', () => {
  const shelf = { auctioneer_known: true, keeper_world_bow_sold: true }
  it.each(['Bid on it', 'Look behind the curtain', 'Leave'])('is known from then on: %s', (label) => {
    expect(take(inStory('auctioneer', 1), label).world.flags.auctioneer_known).toBe(true)
  })
  it.each(['Climb onto the block', 'Outbid the room'])('frees the shelf and three more hours: %s', (label) => {
    const won = take(inStory('auctioneer', 3, {}, {}, shelf), label)
    expect(won.world.flags.auctioneer_done).toBe(true)
    expect(releasedHours(won.world)).toBe(4)
  })
  it('is weaker once the labels are swapped', () => {
    const power = (label: string) => content.eventsById.get('auctioneer_3')!.choices.find((c) => c.label.startsWith(label))!.fight!.power
    expect([power('Climb onto the block'), power('Fight while the labels')]).toEqual([200, 160])
    expect(blocked(inStory('auctioneer', 3), 'Fight while the labels')).not.toBeNull()
    const swapped = take(inStory('auctioneer', 2), 'Swap the labels')
    expect(blocked({ ...swapped, pending: ['auctioneer_3'] }, 'Fight while the labels')).toBeNull()
  })
  it('costs what it says', () => {
    expect(take(inStory('auctioneer', 3), 'Outbid the room').life.gold).toBe(2200)
    expect(blocked(inStory('auctioneer', 3, {}, { gold: 799 }), 'Outbid the room')).toBe('Needs 800 gold')
  })
  const pass = (flags: Record<string, boolean>, year: number, years: number, deeds: GameState['world']['deeds'] = []) =>
    advanceWorld(makeState({ world: { ...world(flags, year), deeds } }), content, rng(), years)
  const sales = (state: GameState) => Object.keys(state.world.flags).filter((k) => k.endsWith('_sold')).length
  it('sells one Keeper every twenty years, and says so', () => {
    expect(sales(pass({ auctioneer_known: true }, 10, 9))).toBe(0)
    const sold = pass({ auctioneer_known: true }, 19, 1)
    expect(sales(sold)).toBe(1)
    expect(sold.news.map((n) => n.text)).toContain('Sold: one hour, one careful owner.')
    expect(sales(pass({ auctioneer_known: true }, 0, 60))).toBe(3)
  })
  it('sells nothing before you know them or after they are done', () => {
    expect(sales(pass({}, 0, 60))).toBe(0)
    expect(sales(pass({ auctioneer_known: true, auctioneer_done: true }, 0, 60))).toBe(0)
  })
  it('sells nothing for forty years after you warn the Keepers', () => {
    const warned = take({ ...inStory('auctioneer', 2, {}, {}, { auctioneer_known: true }), world: world({ auctioneer_known: true }, 15) }, 'Warn the Keepers')
    expect(sales(advanceWorld(warned, content, rng(), 40))).toBe(0)
    expect(sales(advanceWorld(warned, content, rng(), 45))).toBe(1)
  })
})

it('says which age a choice needs', () => {
  const choice = { label: 'x', requires: { minAge: 18 }, outcomes: [{ chance: 1, effects: {} }] }
  expect(choiceBlockReason(makeLife({ age: 17 }), choice, content)).toBe('From age 18')
})

describe('the Tenant', () => {
  const inVoid = (n: number, flags: Record<string, boolean> = {}) => makeState({
    life: makeLife({ age: 40, health: 100, raceLevels: 900, vocation: undefined }), world: world({ void_open: true, ...flags }), pending: [`tenant_${n}`],
  })
  const cards = [1, 2, 3].map((n) => content.eventsById.get(`tenant_${n}`)!)
  it('is met the first time, whatever you say', () => {
    for (const choice of cards[0]!.choices) expect(take(inVoid(1), choice.label).world.flags.tenant_met).toBe(true)
  })
  it('strikes a bargain only if you take the key', () => {
    for (const choice of cards[1]!.choices) {
      expect(Boolean(take(inVoid(2), choice.label).world.flags.tenant_bargained), choice.label).toBe(choice.label.startsWith('Take the key'))
    }
  })
  it('listens to whoever took the key themselves', () => {
    expect(blocked(inVoid(3), 'Hold the key up')).toBe("Needs the Tenant's key")
    expect(blocked(inVoid(3, { tenant_bargained: true }), 'Hold the key up')).not.toBeNull()
    const keyed = inVoid(3)
    expect(blocked({ ...keyed, life: { ...keyed.life, flags: { ...keyed.life.flags, tenant_key: true } } }, 'Hold the key up')).toBeNull()
    expect(cards[2]!.choices.find((c) => c.fight)!.fight!.power).toBe(300)
  })
  it('is never gone for good', () => {
    const flags = cards.flatMap((e) => e.choices.flatMap((c) => [c.success, c.failure, ...(c.outcomes ?? [])].flatMap((r) => r?.effects.deed?.flags ?? [])))
    expect([...new Set(flags)].sort()).toEqual(['tenant_bargained', 'tenant_met'])
  })
})

describe('after the review', () => {
  const sold = (state: GameState) => Object.keys(state.world.flags).filter((k) => k.endsWith('_sold')).length
  it('keeps at most three hours on the shelf, however long the life', () => {
    let state = makeState({ world: world({ auctioneer_known: true }) })
    for (let tap = 0; tap < 60; tap++) state = advanceWorld(state, content, rng(), 10)
    expect(sold(state)).toBe(3)
  })
  it('stops recruiting against the Ashen King once he is gone', () => {
    const requires = content.eventsById.get('adult_demon_expedition')!.requires!
    expect(requires.notWorldFlag).toEqual(['ashen_king_done', 'tomorrow_came'])
  })
  it('never says you got away from a fight that killed you', () => {
    for (const choice of content.eventsById.get('auctioneer_3')!.choices.filter((c) => c.fight)) {
      expect(choice.failure!.log).not.toMatch(/climbed out|got out|escaped/)
    }
  })
  it('locks a check that could kill you', () => {
    for (const [id, beat, label, needs] of [['ashen_king', 1, 'Hold the bridge', 21], ['auctioneer', 2, 'Swap the labels', 11]] as const) {
      expect(blocked(inStory(id, beat, {}, { health: needs - 1 }), label)).toBe(`Needs ${needs} health`)
      const hurt = take(inStory(id, beat, {}, { health: needs, stats: { str: 0, mag: 0, cha: 0, luk: 0, kar: 0 } }), label, false)
      expect(hurt.life.alive).toBe(true)
    }
  })
  it('ends quietly when there is nobody left to cross out', () => {
    const after = take(inStory('unsigner', 1, {}, { people: [spouse] }), 'Put it away')
    expect(after.life.unwritten).toBeUndefined()
    expect(story(after, 'unsigner').ended).toBe(true)
  })
  it('does not give away the name you have to remember', () => {
    const event = content.eventsById.get('unsigner_3')!
    expect(fillNames(event.text, makeLife({ unwritten: friend70 }))).not.toContain('Ada')
  })
})
