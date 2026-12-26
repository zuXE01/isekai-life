import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { CALLING_IDS, callingCloses, callingOffer, higherCallings } from '../../src/engine/ascension'
import { advanceYear } from '../../src/engine/year'
import type { GameState, Life } from '../../src/engine/types'
import { deserialize, serialize } from '../../src/platform/save'
import { makeLife, makeState } from '../helpers/fixtures'

const content = loadContent()
const swordSaint: Partial<Life> = {
  age: 30, stats: { str: 75, mag: 20, cha: 20, luk: 20, kar: 0 },
  weaponPractice: { sword: { drills: 60, fights: 0 } } as Life['weaponPractice'],
}
const game = (patch: Partial<Life>): GameState => makeState({ life: makeLife(patch) })
const ids = (state: GameState) => callingOffer(state.life, content).map((c) => c.id)
const quiet = (state: GameState): GameState => ({ ...state, pending: [] })

describe('higher callings come to the player', () => {
  it('offers a calling when the player ages up after qualifying', () => {
    const before = game(swordSaint)
    expect(ids(before)).toEqual([])
    expect(ids(advanceYear(before, content))).toEqual(['sword_saint'])
  })

  it('offers nothing before the conditions are met, before 16, or after a calling is taken', () => {
    expect(ids(advanceYear(game({ ...swordSaint, stats: { ...swordSaint.stats!, str: 40 } }), content))).toEqual([])
    expect(ids(advanceYear(game({ ...swordSaint, age: 12 }), content))).toEqual([])
    expect(ids(advanceYear(game({ ...swordSaint, flags: { higher_calling: 'Archmage' } }), content))).toEqual([])
  })

  it('never takes a calling without a yes', () => {
    const next = advanceYear(game(swordSaint), content)
    expect(next.life.flags.higher_calling).toBeUndefined()
    expect(next.life.skills.some((s) => s.skillId === 'sword_saint')).toBe(false)
  })

  it('accepts for free, for good', () => {
    const offered = quiet(advanceYear(game(swordSaint), content))
    offered.life = { ...offered.life, actionPoints: 0 }
    const { state } = performAction(offered, content, { type: 'transcend', id: 'sword_saint' })
    expect(state.life.flags.higher_calling).toBe('Sword Saint')
    expect(state.life.actionPoints).toBe(0)
    expect(ids(state)).toEqual([])
    expect(ids(advanceYear(state, content))).toEqual([])
  })

  it('does not nag after Not yet, keeps the calling in Train, and asks again when another opens', () => {
    const offered = quiet(advanceYear(game(swordSaint), content))
    const later = performAction(offered, content, { type: 'defer_calling' }).state
    expect(ids(later)).toEqual([])
    const saved = deserialize(serialize(later))!
    const next = quiet(advanceYear(saved, content))
    expect(ids(next)).toEqual([])
    expect(availableActions(next, content).some((o) => o.action.type === 'transcend' && o.enabled)).toBe(true)
    next.life = { ...next.life, stats: { ...next.life.stats, mag: 85 }, mastery: { ...next.life.mastery, radiance: { rank: 7, progress: 0 } } }
    expect(ids(advanceYear(next, content)).sort()).toEqual(['archmage', 'sword_saint'])
  })

  it('warns when a calling would close the pathway’s own last form', () => {
    const life = makeLife({ age: 40, flags: { path_known_blade_sovereign: true } })
    expect(callingCloses(life, 'sword_saint')).toBe('Sword God')
    expect(callingCloses(life, 'sword_god')).toBeUndefined()
    expect(callingCloses(makeLife({ age: 40 }), 'sword_saint')).toBeUndefined()
  })

  it('knows every calling by id', () => {
    expect(higherCallings(makeLife(), content).map((c) => c.id).sort()).toEqual([...CALLING_IDS].sort())
    expect(CALLING_IDS).toHaveLength(19)
  })
})
