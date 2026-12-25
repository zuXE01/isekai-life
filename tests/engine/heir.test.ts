import { describe, expect, it } from 'vitest'
import { continueAsHeir, heirCandidates, inheritBonus } from '../../src/engine/heir'
import { loadContent } from '../../src/content'
import { finishLife } from '../../src/engine/death'
import { resolveChoice } from '../../src/engine/resolve'
import { personAge } from '../../src/engine/people'
import type { GameState } from '../../src/engine/types'
import { makeContent, makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = makeContent({ skills: [{ id: 'cheat1', name: 'Cheat One', tier: 'unique', text: 't', cheat: true }] })
const heirloom = { id: 'soul_blade', name: 'Soul Blade', slot: 'weapon' as const, text: '.', price: 20, shop: true, weaponType: 'sword' as const, material: 'iron' as const, grade: 'common' as const, stat: 'str' as const, power: 4 }
const kids = [
  makePerson({ id: 'p1', name: 'Spouse', role: 'spouse', bornAt: -2, affinity: 80 }),
  makePerson({ id: 'p2', name: 'Ava', role: 'child', bornAt: 30, affinity: 70, inParty: true }),
  makePerson({ id: 'p3', name: 'Bex', role: 'child', bornAt: 34, affinity: 40 }),
  makePerson({ id: 'p4', name: 'Cal', role: 'child', bornAt: 36, alive: false, diedAt: 40 }),
  makePerson({ id: 'p5', name: 'Old Pal', role: 'friend', bornAt: -5 }),
]
const dead = (over: Partial<GameState> = {}): GameState =>
  makeState({
    life: makeLife({
      name: 'Rook', age: 60, alive: false, deathCause: 'old_age', gold: 201, people: kids,
      stats: { str: 20, mag: 73, cha: 10, luk: 10, kar: 5 },
      skills: [{ skillId: 'cheat1', tier: 'unique' }, { skillId: 'other', tier: 'common' }],
      guild: { guildId: 'adventurers', rank: 'C', reputation: 300 },
    }),
    endingId: 'fallback',
    meta: { endingsUnlocked: ['fallback'], recentEvents: [], totalLives: 1 },
    ...over,
  })

describe('heirs', () => {
  it('only living children of a finished life are candidates', () => {
    expect(heirCandidates(dead()).map((p) => p.name)).toEqual(['Ava', 'Bex'])
    expect(heirCandidates(dead({ endingId: undefined }))).toEqual([])
  })
  it('refuses a living, unfinished or wrong choice', () => {
    expect(() => continueAsHeir(makeState({ life: makeLife({ people: kids }) }), 'p2', content)).toThrow()
    expect(() => continueAsHeir(dead({ endingId: undefined }), 'p2', content)).toThrow()
    expect(() => continueAsHeir(dead(), 'p4', content)).toThrow()
    expect(() => continueAsHeir(dead(), 'p5', content)).toThrow()
    expect(() => continueAsHeir(dead(), 'nobody', content)).toThrow()
  })
  it('continues the line as the chosen child', () => {
    const s = continueAsHeir(dead(), 'p2', content)
    const life = s.life
    expect(life).toMatchObject({ name: 'Ava', sex: 'f', raceId: 'human', age: 30, alive: true, gold: 100, health: 100 })
    expect(life.skills).toEqual([{ skillId: 'cheat1', tier: 'unique' }])
    expect(life.cheatSkill).toBe('cheat1')
    expect(life.flags).toMatchObject({ heir: true, ancestor_name: 'Rook' })
    expect(life.origin.earthDeath).toBe('')
    expect(life.guild).toBeUndefined()
    expect(life.dive).toBeUndefined()
    expect(life.jobs).toEqual([])
    expect(s.pending).toEqual([])
    expect(s.chains).toEqual([])
    expect(s.endingId).toBeUndefined()
    const byName = Object.fromEntries(life.people.map((p) => [p.name, p]))
    expect(Object.keys(byName).sort()).toEqual(['Bex', 'Rook', 'Spouse'])
    expect(byName.Rook).toMatchObject({ role: 'parent', alive: false, diedAt: 30, affinity: 70, bornAt: -30 })
    expect(personAge(life, byName.Rook)).toBe(60)
    expect(byName.Spouse).toMatchObject({ role: 'parent', alive: true })
    expect(personAge(life, byName.Spouse)).toBe(62)
    expect(byName.Bex).toMatchObject({ role: 'sibling', alive: true })
    expect(personAge(life, byName.Bex)).toBe(26)
    expect(life.people.some((p) => p.inParty)).toBe(false)
    expect(life.people.map((p) => p.id)).toEqual(life.people.map((_, i) => `p${i + 1}`))
    expect(life.log).toEqual([{ age: 30, text: 'You are Ava Testwood, child of Rook. The Testwood line continues.' }])
    expect(s.bloodline).toEqual({
      name: 'Testwood', generation: 2, inheritedBonus: { mag: 7 },
      ancestors: [{ name: 'Rook', raceId: 'human', age: 60, endingId: 'fallback', memories: [] }],
      mystery: { chapter: 0 },
    })
    expect(s.meta.endingsUnlocked).toEqual(['fallback'])
    expect(s.version).toBe(9)
  })
  it('works for a line with no surname', () => {
    const s = continueAsHeir(dead({ bloodline: { name: '', generation: 1, inheritedBonus: {}, ancestors: [] } }), 'p3', content)
    expect(s.life.log[0].text).toBe('You are Bex, child of Rook. Your family line continues.')
  })
  it('passes the equipped soul-forged weapon to an heir with a fresh uid', () => {
    const c = makeContent({ ...content, items: [heirloom] })
    const parent = dead({
      life: makeLife({
        ...dead().life,
        inventory: [{ uid: 'i8', itemId: 'soul_blade', years: 28, soulName: 'Northwind' }],
        equipped: { weapon: 'i8' },
        nextItemUid: 9,
      }),
    })
    const result = continueAsHeir(parent, 'p2', c)
    expect(result.life.inventory).toEqual([{ uid: 'i1', itemId: 'soul_blade', years: 28, soulName: 'Northwind' }])
    expect(result.life.equipped).toEqual({ weapon: 'i1' })
    expect(result.life.nextItemUid).toBe(2)
    expect(result.life.log[0].text.endsWith(' You carry Northwind.')).toBe(true)
  })
  it('skips an heirloom whose item id is missing from content', () => {
    const parent = dead({
      life: makeLife({
        ...dead().life,
        inventory: [{ uid: 'i8', itemId: 'removed_blade', years: 28, soulName: 'Northwind' }],
        equipped: { weapon: 'i8' },
      }),
    })
    const result = continueAsHeir(parent, 'p2', content)
    expect(result.life.inventory).toEqual([])
    expect(result.life.equipped).toEqual({})
  })
  it('adds the bonus to the heir’s stats, clamped at 100', () => {
    const strong = makeContent({ ...content, races: [{ id: 'human', name: 'Human', family: 'kin', lifespan: 75, raceLevels: 0, statMods: { mag: 95 }, weight: 1 }] })
    const s = continueAsHeir(dead(), 'p2', strong)
    expect(s.life.stats.mag).toBe(100)
  })
})

describe('inheritBonus', () => {
  it('gives 10% of the top stat, capped at 10 per life and 20 in total', () => {
    const p = makeLife({ stats: { str: 20, mag: 73, cha: 10, luk: 10 } })
    expect(inheritBonus(p, {})).toEqual({ mag: 7 })
    expect(inheritBonus(p, { mag: 17, str: 3 })).toEqual({ mag: 20, str: 3 })
    expect(inheritBonus(makeLife({ stats: { str: 100, mag: 100, cha: 100, luk: 100 } }), {})).toEqual({ str: 10 })
  })
})

it('keeps a family account of a breakthrough without passing on progress',()=>{
  const parent=dead()
  parent.life.breakthroughs=[{age:47,text:'Spell Surge II'}]
  parent.life.career={version:1,combat:'mage',bank:{smith:22}}
  const child=continueAsHeir(parent,'p2',content)
  expect(child.bloodline.ancestors.at(-1)?.lastBreakthrough).toBe('Spell Surge II')
  expect(child.life.breakthroughs).toBeUndefined()
  expect(child.life.growth).toBeUndefined()
  expect(child.life.career).toBeUndefined()
})

it('leaves an heir a world where a freed Keeper stays gone', () => {
  const real = loadContent()
  const life = makeLife({ age: 40, health: 100, people: kids, stats: { cha: 100, luk: 100 } })
  // A roll of 96+ always succeeds and 5 or less always fails, so search for a seed that wins.
  const won = Array.from({ length: 20 }, (_, i) =>
    resolveChoice(makeState({ life, rngState: i * 7919 + 1, pending: ['keeper_world_sword'] }), real, 1).state)
    .find((state) => state.life.inventory.length > 0)!
  expect(won.life.inventory[0]!.itemId).toBe('world_sword')
  expect(won.life.flags.shortened).toBe(true)
  expect(won.life.health).toBe(80)
  const ended = finishLife({ ...won, life: { ...won.life, alive: false, deathCause: 'old_age' } }, real)
  const heir = continueAsHeir(ended, 'p2', real)
  expect(heir.world.flags.keeper_world_sword_gone).toBe(true)
  expect(heir.life.inventory).toEqual([])
})
