import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keepers } from '../../src/content/keepers'
import { voidOrder } from '../../src/content/void'
import { performAction } from '../../src/engine/actions'
import { choiceBlockReason, meetsRequires } from '../../src/engine/conditions'
import { finishLife } from '../../src/engine/death'
import { doorHolder, finaleState, missingDay } from '../../src/engine/finale'
import { continueAsHeir } from '../../src/engine/heir'
import { fillNames } from '../../src/engine/people'
import { resolveChoice } from '../../src/engine/resolve'
import { canRevive } from '../../src/engine/revive'
import type { GameState, Life } from '../../src/engine/types'
import { advanceYear } from '../../src/engine/year'
import { makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()
type Flags = Record<string, boolean>
const hours = (n: number): Flags => Object.fromEntries(keepers.slice(0, n).map(({ itemId }) => [`keeper_${itemId}_gone`, true]))
const world = (flags: Flags = {}, extra: Partial<GameState['world']> = {}): GameState['world'] => ({ ...makeState().world, flags, ...extra })
const walked = [...voidOrder]
/** Someone who has seen everything in the Void except the end of the road. */
const below = (flags: Flags = {}, life: Partial<Life> = {}, extra: Partial<GameState['world']> = {}) => makeState({
  life: makeLife({ name: 'Mira', age: 40, health: 100, actionPoints: 10, vocation: undefined, seenEvents: walked, ...life }),
  world: world({ void_open: true, ...flags }, extra), pending: [],
})
const visit = (state: GameState) => performAction({ ...state, life: { ...state.life, actionPoints: 10, flags: { ...state.life.flags, void_year: false } } }, content, { type: 'visit_void' }).state
const met = { hero_met: true }
const atDoor = (flags: Flags = {}, life: Partial<Life> = {}, extra: Partial<GameState['world']> = {}) =>
  visit(below({ ...met, ...flags }, { seenEvents: [...walked, 'hero_talk'], ...life }, extra))
const card = (state: GameState) => content.eventsById.get(state.pending[0]!)!
const labels = (state: GameState) => card(state).choices.map((c) => fillNames(c.label, state.life, content))
const find = (state: GameState, label: string) => {
  const index = labels(state).findIndex((l) => l.startsWith(label))
  if (index < 0) throw new Error(`${card(state).id} has no "${label}": ${labels(state).join(', ')}`)
  return index
}
const reason = (state: GameState, label: string) => choiceBlockReason(state.life, card(state).choices[find(state, label)]!, content, state.world)
function choose(state: GameState, label: string, good = true): GameState {
  const index = find(state, label)
  const choice = card(state).choices[index]!
  if (!choice.check) return resolveChoice(state, content, index).state
  for (let i = 1; i < 400; i++) {
    const r = resolveChoice({ ...state, rngState: i * 7919 }, content, index)
    if (r.logs[0] === (good ? choice.success : choice.failure)!.log) return r.state
  }
  throw new Error('never happened')
}
const ending = (state: GameState) => finishLife({ ...state, life: { ...state.life, alive: false, deathCause: state.life.deathCause ?? 'old_age' } }, content).endingId

describe('hours as a requirement', () => {
  it('says how many you have', () => {
    expect(reason(atDoor(hours(1)), 'Free')).toBe('Needs 3 released hours (you have 1)')
    expect(reason(atDoor(hours(3)), 'Free')).toBeNull()
    expect(meetsRequires(makeLife({}), { minHours: 3 }, content, { world: world(hours(2)) })).toBe(false)
    expect(() => resolveChoice(atDoor(hours(1)), content, find(atDoor(), 'Free'))).toThrow('choice unavailable')
  })
})

describe('how the story stands', () => {
  it('reads it from the world', () => {
    expect(finaleState(world())).toBe('held')
    expect(finaleState(world({ door_held: true }))).toBe('held_by_you')
    expect(finaleState(world({ door_held: true, tenant_loose: true }))).toBe('loose')
    expect(finaleState(world({ door_held: true, tomorrow_came: true }))).toBe('free')
  })
  it('names whoever holds the door, newest first', () => {
    const deed = (by: string, year: number) => ({ id: 'door_held', text: '', by, generation: 1, year })
    expect(doorHolder(world())).toBe('someone you used to be')
    expect(doorHolder(world({}, { deeds: [deed('Ada', 1), deed('Bo', 9)] }))).toBe('Bo')
  })
})

describe('meeting Wendell', () => {
  it('waits at the end of the road, then talks, then offers the choice', () => {
    expect(visit(below({}, { seenEvents: walked.slice(0, -1) })).pending).toEqual(['tenant_3'])
    let state = visit(below())
    expect(state.pending).toEqual(['hero_first_none'])
    state = visit(resolveChoice(state, content, 0).state)
    expect(state.world.flags.hero_met).toBe(true)
    expect(state.pending).toEqual(['hero_talk'])
    expect(visit(resolveChoice(state, content, 0).state).pending).toEqual(['finale_held'])
  })
  it('remembers how the mystery ended, going by the latest life', () => {
    const deed = (id: string, year: number) => ({ id, text: '', by: 'A', generation: 1, year })
    const first = (flags: Flags, deeds: GameState['world']['deeds'] = []) => visit(below(flags, {}, { deeds })).pending[0]
    expect(first({ mystery_chapter_5_first: true })).toBe('hero_first_names')
    expect(first({ mystery_chapter_5_second: true })).toBe('hero_first_blank')
    expect(first({ mystery_chapter_5_record: true })).toBe('hero_first_record')
    expect(first({ mystery_chapter_5_first: true, mystery_chapter_5_second: true }, [deed('mystery_chapter_5_second', 1), deed('mystery_chapter_5_first', 5)])).toBe('hero_first_names')
  })
  it('thanks you for the Ashen King only if you sat with him', () => {
    const text = (flags: Flags) => { const s = visit(below({ ...met, ...flags }, { seenEvents: walked })); return fillNames(card(s).text, s.life, content) }
    expect(text({ ashen_king_mercy: true })).toContain('mayor')
    expect(text({})).not.toContain('mayor')
  })
  it('lets later lives go straight to the door, every time', () => {
    const later = visit(below(met, { seenEvents: ['hero_talk'] }))
    expect(later.pending).toEqual(['finale_held'])
    const waited = choose(later, 'Not today')
    expect(visit(waited).pending).toEqual(['finale_held'])
  })
})

describe('the three ways out', () => {
  it('frees them, and you live on', () => {
    const freed = choose(atDoor(hours(3)), 'Free')
    expect(freed.life.alive).toBe(true)
    expect(freed.world.flags.tomorrow_came).toBe(true)
    expect(ending(freed)).toBe('wednesday')
  })
  it.each<[string, Partial<Life>]>([
    ['anyone', {}], ['the ageless', { flags: { demon_sovereign: true } }], ['a second dawn', { cheatSkill: 'second_dawn' }],
    ['the undying', { skills: [{ skillId: 'true_immortal', tier: 'unique' }] }],
  ])('takes their place for good: %s', (_, life) => {
    const state = atDoor({}, life)
    expect(labels(state).find((l) => l.startsWith('Take their place'))).toContain('This life ends here')
    const held = choose(state, 'Take their place')
    expect(held.life).toMatchObject({ alive: false, deathCause: 'the_door' })
    expect(held.world.flags.door_held).toBe(true)
    const done = finishLife(held, content)
    expect(done.endingId).toBe('held_the_door')
    expect(canRevive(held)).toBe(false)
    expect(canRevive(done)).toBe(false)
  })
  it('lets the Tenant out, with your key if you have one', () => {
    const out = choose(atDoor(), 'Let the Tenant out')
    expect(out.life).toMatchObject({ alive: true, gold: atDoor().life.gold + 300 })
    expect(out.world.flags.tenant_loose).toBe(true)
    expect(ending(out)).toBe('do_not_disturb')
    expect(labels(atDoor({ tenant_bargained: true }, { flags: { tenant_key: true } })).join()).toContain('Give the Tenant your key')
  })
  it('puts the day back, and forgets the bad ending', () => {
    const out = atDoor({ tenant_loose: true })
    expect(out.pending).toEqual(['finale_loose'])
    expect(finaleState(choose(out, 'Talk them back', false).world)).toBe('loose')
    for (const way of ['Talk them back', 'Wind the clock']) expect(finaleState(choose(out, way).world)).toBe('held')
    const regret = visit({ ...choose(atDoor(), 'Let the Tenant out'), pending: [] })
    expect(ending(choose(regret, 'Talk them back'))).not.toBe('do_not_disturb')
  })
  it('refuses a card the world has moved past', () => {
    for (const flags of [{ tomorrow_came: true }, { tenant_loose: true }] as Flags[]) {
      const stale = { ...atDoor(hours(3)), world: world({ ...hours(3), ...met, ...flags }) }
      for (const label of ['Free', 'Take their place', 'Let the Tenant out']) expect(reason(stale, label), label).toBe('Too late for that')
      expect(reason(stale, 'Not today')).toBeNull()
    }
  })
  it('can always still end well', () => {
    for (const flags of [{}, { door_held: true }, { tenant_loose: true }, { door_held: true, tenant_loose: true }] as Flags[]) {
      let state = atDoor({ ...hours(3), ...flags })
      if (finaleState(state.world) === 'loose') state = visit(choose(state, 'Talk them back'))
      expect(finaleState(choose(state, 'Free').world)).toBe('free')
    }
  })
})

describe('what later lives find', () => {
  it('finds the earlier life holding the door, by name', () => {
    const child = makePerson({ id: 'p1', name: 'Pip', role: 'child', bornAt: 10 })
    const done = finishLife(choose(atDoor({}, { people: [child] }), 'Take their place'), content)
    const heir = continueAsHeir(done, 'p1', content)
    const state = visit({ ...heir, pending: [], life: { ...heir.life, age: 20 } })
    expect(state.pending).toEqual(['finale_held_by_you'])
    expect(fillNames(card(state).text, state.life, content)).toContain('Mira')
    expect(labels(state)).toEqual(expect.arrayContaining([expect.stringContaining('Free Mira')]))
  })
  it('falls back when the deed is long forgotten', () => {
    const state = atDoor({ door_held: true })
    expect(fillNames(card(state).text, state.life, content)).toContain('someone you used to be')
  })
  it('loses a day every fifth year while the Tenant is out', () => {
    const lose = (year: number, flags: Flags, ap = 10, step = 1) => missingDay(makeState({ life: makeLife({ actionPoints: ap, log: [] }), world: world(flags, { year }) }), step)
    const loose = { tenant_loose: true }
    expect(lose(5, loose).life.actionPoints).toBe(8)
    expect(lose(5, loose).life.log.at(-1)?.text).toBe('Thursday did not happen. Nobody could say where it went.')
    expect(lose(6, loose).life.actionPoints).toBe(10)
    expect(lose(5, {}).life.actionPoints).toBe(10)
    expect(lose(5, { ...loose, tomorrow_came: true }).life.actionPoints).toBe(10)
    expect(lose(5, loose, 2).life.actionPoints).toBe(1)
    expect(lose(12, loose, 10, 10).life.actionPoints).toBe(8)
  })
  it('loses it when the year turns', () => {
    const turn = (flags: Flags) => advanceYear(makeState({ life: makeLife({ age: 30, health: 100, vocation: undefined }), world: world(flags, { year: 4 }), pending: [] }), content).life
    expect(turn({ tenant_loose: true }).log.map((l) => l.text).join()).toContain('Thursday did not happen')
    expect(turn({}).log.map((l) => l.text).join()).not.toContain('Thursday did not happen')
    expect(turn({}).actionPoints - turn({ tenant_loose: true }).actionPoints).toBe(2)
  })
  it('has mornings, Wendell and no villains once tomorrow comes', () => {
    const free = world({ tomorrow_came: true, stair_known: true, void_open: true })
    expect(visit({ ...below(), world: free }).pending).toEqual(['void_morning'])
    for (const id of ['wendell_fishing', 'wendell_door', 'wendell_sandwich']) {
      const event = content.eventsById.get(id)!
      expect(event.once).toBe(true)
      expect(meetsRequires(makeLife({ age: 30 }), event.requires, content, { world: free })).toBe(true)
      expect(meetsRequires(makeLife({ age: 30 }), event.requires, content, { world: world(met) })).toBe(false)
    }
    for (const arc of content.arcs.filter((a) => a.kind === 'villain')) {
      expect(meetsRequires(makeLife({ age: 30, people: [makePerson({ role: 'friend' })] }), arc.trigger.requires, content, { world: free }), arc.id).toBe(false)
    }
  })
})
