import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keepers } from '../../src/content/keepers'
import { villainEvents } from '../../src/content/villains'
import { voidOrder } from '../../src/content/void'
import { availableActions, performAction } from '../../src/engine/actions'
import { nearlyHopeless } from '../../src/engine/combat'
import { choiceBlockReason, meetsRequires } from '../../src/engine/conditions'
import { secondDawn } from '../../src/engine/dawn'
import { pickEnding } from '../../src/engine/death'
import { evolve } from '../../src/engine/evolution'
import { continueAsHeir } from '../../src/engine/heir'
import { keeperVisit, releasedHours, releaseHours } from '../../src/engine/keepers'
import { epitaph } from '../../src/engine/memory'
import { fillNames, makePerson as newPerson } from '../../src/engine/people'
import { resolveChoice } from '../../src/engine/resolve'
import { canRevive } from '../../src/engine/revive'
import { createRng } from '../../src/engine/rng'
import { hearOfStair, reachFloor } from '../../src/engine/stair'
import { storyStep } from '../../src/engine/story'
import type { GameState, Life } from '../../src/engine/types'
import { advanceYear } from '../../src/engine/year'
import { makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()
const event = (id: string) => content.eventsById.get(id)!
const world = (flags: Record<string, boolean> = {}): GameState['world'] => ({ ...makeState().world, flags })
const immortal: Partial<Life> = { age: 400, health: 100, skills: [{ skillId: 'true_immortal', tier: 'transcendent' }] }

describe('cards that no longer fit', () => {
  it('drops a waiting spouse card once there is no spouse', () => {
    const life = makeLife({ age: 40, health: 100, people: [makePerson({ role: 'spouse', alive: false })] })
    const state = makeState({ life, pending: ['elder_apprentice', 'people_spouse_argument', 'child_magic_spark'] })
    expect(resolveChoice(state, content, 1).state.pending).toEqual(['child_magic_spark'])
  })
  it('keeps it while the marriage lasts', () => {
    const life = makeLife({ age: 40, health: 100, people: [makePerson({ role: 'spouse' })] })
    const state = makeState({ life, pending: ['elder_apprentice', 'people_spouse_argument'] })
    expect(resolveChoice(state, content, 1).state.pending).toEqual(['people_spouse_argument'])
  })
})

describe('guild runners', () => {
  const fits = (id: string, life: Life) => meetsRequires(life, event(id).requires, content, makeState({ life }))
  const member = { guildId: 'lantern_guild', rank: 'F' as const, reputation: 0 }
  it('are not members, and members are not asked', () => {
    const ran = resolveChoice(makeState({ life: makeLife({ age: 15 }), pending: ['teen_guild_runner'] }), content, 0).state.life
    expect(fits('adult_guild_quest', { ...ran, age: 20 })).toBe(false)
    expect(fits('adult_guild_quest', makeLife({ age: 20, guild: member }))).toBe(true)
    expect(fits('teen_guild_runner', makeLife({ age: 15, guild: member }))).toBe(false)
  })
})

describe('the goddess', () => {
  it('does not sell a cure to somebody who is well', () => {
    const cure = event('goddess_bargain').choices[3]!
    expect(choiceBlockReason(makeLife({ health: 100 }), cure, content)).toBe('You are already well')
    expect(choiceBlockReason(makeLife({ health: 60 }), cure, content)).toBeNull()
  })
  it('does not bargain with children', () => {
    const bargain = (age: number) => availableActions(makeState({ life: makeLife({ age, goddess: { favour: 20, boonUsed: false } }) }), content).find((o) => o.action.type === 'bargain')!
    expect(bargain(8)).toMatchObject({ enabled: false, reason: 'Too young · from age 12' })
    expect(bargain(12).enabled).toBe(true)
  })
  it('forgets a crowning that the second dawn undid', () => {
    const life = makeLife({ alive: false, deathCause: 'crowning', cheatSkill: 'second_dawn', flags: { ending_the_demon_sovereign: true } })
    expect(secondDawn(makeState({ life, bloodline: { ...makeState().bloodline, dawnUsed: false } }), content).life.flags.ending_the_demon_sovereign).toBeFalsy()
  })
})

describe('endings and epitaphs', () => {
  it('proves the heretic right in any later chapter', () => {
    const life = makeLife({ alive: false, deathCause: 'old_age', goddess: { favour: -50, boonUsed: false } })
    const at = (chapter: number) => pickEnding(life, content, makeState({ life, bloodline: { ...makeState().bloodline, mystery: { chapter } } })).id
    expect(at(1)).not.toBe('the_heretic_who_was_right')
    expect(at(2)).toBe('the_heretic_who_was_right')
    expect(at(4)).toBe('the_heretic_who_was_right')
  })
  it('does not say the same memory twice', () => {
    const said = 'the message Bastien left behind'
    const life = makeLife({ alive: false, deathCause: 'old_age', memories: ['a', 'b'].map((id) => ({ id, text: said, age: 5, tags: [], weight: 2 })) })
    expect(epitaph(life, content).split(said)).toHaveLength(2)
  })
  it('uses the right article for a new form', () => {
    expect(evolve(makeLife({ raceId: 'slime', age: 30, raceLevels: 20 }), 'slime_ooze', content).logs[0]).toBe('You evolved into an Ooze Warden.')
  })
})

describe('a family story that comes due', () => {
  it('waits for the heir when this life ends the same year', () => {
    const seed = { id: 'promise_return', event: 'seed_promise_return', from: 1, to: 3, carry: 'bloodline' as const, plantedBy: 'Ada' }
    const life = makeLife({ age: 40, health: 1, flags: { magic_near_death_queued: true }, arcs: [] })
    for (let n = 1; n < 60; n++) {
      const end = advanceYear(makeState({ life: { ...life, age: 74 }, seeds: [seed], pending: [], rngState: n * 7919 }), content)
      if (!end.life.alive) { expect(end.seeds).toContainEqual(seed); return }
    }
    throw new Error('nobody died')
  })
})

describe('someone who cannot die of age', () => {
  const leave = (life: Partial<Life>) => availableActions(makeState({ life: makeLife(life) }), content).find((o) => o.action.type === 'depart')
  it('can choose to stop', () => {
    expect(leave({ age: 400 })).toBeUndefined()
    expect(leave(immortal)?.label).toContain('This life ends here')
    const { state } = performAction(makeState({ life: makeLife(immortal), pending: [] }), content, { type: 'depart' })
    expect(state.life).toMatchObject({ alive: false, deathCause: 'departed' })
    expect(canRevive(state)).toBe(false)
  })
})

describe('the Pale Auctioneer', () => {
  it('always leaves enough hours for the finale', () => {
    const wins = villainEvents.find((e) => e.id === 'auctioneer_3')!.choices.flatMap((c) => [c.success, ...(c.outcomes ?? [])]).filter((b) => b?.effects.releaseHours)
    expect(wins.map((b) => b!.effects.releaseHours)).toEqual([3, 3, 3])
  })
  it('does not stop the Keeper who is at your door', () => {
    const waiting = `keeper_${keepers[0]!.itemId}`
    for (let n = 1; n < 40; n++) {
      const after = releaseHours(world(), keepers.length, createRng(n), [waiting])
      expect(after.flags[`${waiting}_gone`]).toBeFalsy()
      expect(releasedHours(after)).toBe(keepers.length - 1)
    }
  })
})

describe('the Void for later lives', () => {
  const visit = (flags: Record<string, boolean>, life: Partial<Life> = {}) => performAction(makeState({
    life: makeLife({ age: 40, health: 100, actionPoints: 10, vocation: undefined, ...life }), world: world({ void_open: true, ...flags }), pending: [],
  }), content, { type: 'visit_void' })
  it('always leads back to the door once somebody has met the Hero', () => {
    expect(visit({ hero_met: true }, { seenEvents: ['hero_talk', 'finale_held'] }).state.pending).toEqual(['finale_held'])
    expect(visit({ hero_met: true, tenant_loose: true }, { seenEvents: ['finale_loose'] }).state.pending).toEqual(['finale_loose'])
  })
  it('says something else once the day has happened', () => {
    expect(visit({ tomorrow_came: true }).logs.join()).not.toContain('has not happened yet')
  })
  it('knows whose key it is', () => {
    const label = (life: Partial<Life>) => {
      const { state } = visit({ hero_met: true, tenant_bargained: true }, { seenEvents: [...voidOrder, 'hero_talk'], ...life })
      return fillNames(event('finale_held').choices[2]!.label, state.life, content)
    }
    expect(label({ flags: { tenant_key: true } })).toBe('Give the Tenant your key')
    expect(label({})).toBe('Let the Tenant out')
    const key = event('tenant_3').choices[1]!
    expect(choiceBlockReason(makeLife({}), key, content, world({ tenant_bargained: true }))).toBe("Needs the Tenant's key")
    expect(resolveChoice(makeState({ life: makeLife({ age: 30 }), pending: ['tenant_2'] }), content, 0).state.life.flags.tenant_key).toBe(true)
  })
  it('gives you something for beating the Tenant', () => {
    expect(event('tenant_3').choices[0]!.success!.effects.releaseHours).toBe(1)
  })
})

describe('after tomorrow comes', () => {
  const free = world({ tomorrow_came: true, stair_known: true, mystery_clue: true })
  it('ends whatever the villains were in the middle of', () => {
    const arcs = ['ashen_king', 'mystery_chapter_4'].map((id) => ({ id, beat: 0, nextAt: 30, branch: {} }))
    const life = makeLife({ age: 30, health: 100, arcs })
    const { state, cards } = storyStep(makeState({ life, world: free, pending: [] }), content, createRng(3))
    expect(cards).not.toContain('ashen_king_1')
    expect(state.life.arcs.filter((a) => arcs.some(({ id }) => id === a.id)).every((a) => a.ended)).toBe(true)
  })
  it('starts no mystery, sends no Keeper and hunts no Ashen King', () => {
    const life = makeLife({ age: 45, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 } })
    for (let chapter = 0; chapter < 5; chapter++) {
      const state = makeState({ life, world: free, bloodline: { ...makeState().bloodline, mystery: { chapter } } })
      const arc = content.arcs.find((a) => a.id === `mystery_chapter_${chapter + 1}`)!
      expect(meetsRequires(life, arc.trigger.requires, content, state), arc.id).toBe(false)
    }
    expect(meetsRequires(life, event('adult_demon_expedition').requires, content, makeState({ life, world: free }))).toBe(false)
    for (let n = 0; n < 200; n++) expect(keeperVisit(makeState({ life: { ...life, id: `life-${n}` }, world: free }))).toBeUndefined()
  })
})

describe('small things on the Stair and at the door', () => {
  it('sends no grave card to the child of whoever holds the door', () => {
    const child = makePerson({ id: 'p1', role: 'child', bornAt: 10 })
    const heirOf = (deathCause: string) => continueAsHeir({ ...makeState({ life: makeLife({ age: 40, alive: false, deathCause, people: [child] }) }), endingId: 'ordinary_life' }, 'p1', content)
    expect(heirOf('the_door').chains.some((c) => c.id.startsWith('epilogue_grave'))).toBe(false)
    expect(heirOf('departed').chains.some((c) => c.id.startsWith('epilogue_grave'))).toBe(false)
    expect(heirOf('old_age').chains.some((c) => c.id.startsWith('epilogue_grave'))).toBe(true)
  })
  it('does not promise death to somebody who would be saved', () => {
    const weak = makeLife({ age: 30 })
    expect(nearlyHopeless(weak, content, 400)).toBe(true)
    expect(nearlyHopeless({ ...weak, flags: { goddess_fight: true } }, content, 400)).toBe(false)
  })
  it('does not rest on a landing you may have died on', () => {
    expect(reachFloor(makeState({ world: world() }), 10).logs.join()).not.toContain('You rest')
  })
  it('tells you when you first hear of it', () => {
    const state = makeState({ life: makeLife({ age: 30, health: 100 }), world: world({ mystery_clue: true }), pending: [] })
    expect(hearOfStair(state.world).flags.stair_known).toBe(true)
    expect(advanceYear(state, content).life.log.map((l) => l.text).join()).toContain('Endless Stair')
  })
  it('warns that a correction is for good', () => {
    expect(event('unsigner_2').choices[2]!.label).toContain('for good')
  })
})

describe('people and places', () => {
  it('gives nobody the name or face of whoever was unwritten', () => {
    const gone = makePerson({ id: 'p1', name: 'Bastien', sex: 'm' })
    const before = makeLife({ people: [makePerson({ id: 'p0' }), gone] })
    const life = { ...before, people: [before.people[0]!], unwritten: gone }
    const face = (from: Life, n: number) => newPerson(from, content, createRng(n), 'friend', { sex: 'm' })
    const taken = face({ ...before, people: [before.people[0]!] }, 1).appearance
    for (let n = 1; n < 300; n++) {
      const person = face(life, n)
      expect(person.name).not.toBe('Bastien')
      expect(person.appearance).not.toEqual(taken)
    }
  })
  it('has its own ending for losing to a legend', () => {
    const life = makeLife({ alive: false, deathCause: 'villain' })
    expect(pickEnding(life, content, makeState({ life })).id).toBe('footnote_to_a_legend')
  })
  it('starts every festival name with a capital', () => {
    for (const { festivals } of content.kingdoms) for (const { name } of festivals ?? []) expect(name).toMatch(/^[A-Z]/)
  })
})

describe('what the last review found', () => {
  it('gives back whoever was crossed out when the Hero goes home', () => {
    const friend = makePerson({ id: 'p1', name: 'Odalys', role: 'friend' })
    const arcs = [{ id: 'unsigner', beat: 1, nextAt: 34, branch: {} }]
    const life = makeLife({ age: 31, health: 100, arcs, people: [], unwritten: friend })
    const after = (ended: boolean) => storyStep(makeState({ life: { ...life, arcs: arcs.map((a) => ({ ...a, ended })) }, world: world({ tomorrow_came: true }), pending: [] }), content, createRng(2)).state.life
    const home = after(false)
    expect(home.unwritten).toBeUndefined()
    expect(home.people.map((p) => p.name)).toContain('Odalys')
    expect(home.log.at(-1)!.text).toContain('Odalys is at the door')
    // Someone given up for good stays gone.
    expect(after(true).unwritten?.name).toBe('Odalys')
  })
  it('sends a letter and no ghost from a parent who is not dead', () => {
    const child = makePerson({ id: 'p1', role: 'child', bornAt: 10 })
    const arcs = [{ id: 'cult', beat: 0, nextAt: 50, branch: {} }]
    const kinds = (deathCause: string) => continueAsHeir({ ...makeState({ life: makeLife({ age: 40, alive: false, deathCause, people: [child], arcs }) }), endingId: 'ordinary_life' }, 'p1', content).chains.map((c) => c.id).join()
    expect(kinds('old_age')).toContain('ghost')
    for (const cause of ['the_door', 'departed']) {
      expect(kinds(cause)).not.toContain('ghost')
      expect(kinds(cause)).toContain('letter')
    }
  })
  it('has an ending for walking away', () => {
    const life = makeLife({ alive: false, deathCause: 'departed' })
    expect(pickEnding(life, content, makeState({ life })).id).toBe('further_down_the_road')
  })
})
