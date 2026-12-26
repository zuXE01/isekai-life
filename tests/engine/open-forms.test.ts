import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { openForms, routes } from '../../src/content/destiny'
import { availableActions, performAction } from '../../src/engine/actions'
import { callingCloses, higherCallings } from '../../src/engine/ascension'
import { combatPower } from '../../src/engine/combat'
import { lessonYear } from '../../src/engine/director'
import type { GameState, Life } from '../../src/engine/types'
import { makeLife, makeState } from '../helpers/fixtures'

const content = loadContent()
const top = (pathId: string, patch: Partial<Life> = {}) => makeLife({
  age: 40, path: { pathId, step: 0, digestion: 100 },
  vocation: { line: ['swordsman', 'swordmaster'] }, jobs: [{ jobId: 'swordmaster', level: 25 }], ...patch,
})
const ready = (life: Life, id: string) => higherCallings(life, content).find((c) => c.id === id)!.ready
const ascend = (life: Life, id: string) =>
  performAction(makeState({ life }) as GameState, content, { type: 'transcend', id }).state.life

describe('final forms of the open pathways', () => {
  it('gives every pathway exactly one final form', () => {
    expect(openForms.map((f) => f.id).sort()).toEqual(['chronicler', 'ember', 'gambler', 'masked_one'])
    const forms = [...routes, ...openForms]
    expect(forms.map((f) => f.id).sort()).toEqual(content.paths.map((p) => p.id).sort())
    expect(new Set(forms.map((f) => f.skill)).size).toBe(16)
  })

  it.each(openForms)('$path leads to $apex', ({ id, skill, apex }) => {
    expect(ready(top(id), skill)).toBe(true)
    expect(ready(top(id, { path: { pathId: id, step: 0, digestion: 90 } }), skill)).toBe(false)
    expect(ready(top(id, { path: { pathId: id, step: 1, digestion: 100 } }), skill)).toBe(false)
    expect(ready(top('abyss'), skill)).toBe(false)
    const life = ascend(top(id), skill)
    expect(life.flags.higher_calling).toBe(apex)
    // The class is not part of this pathway, so it stays as it was.
    expect(life.vocation?.line).toEqual(['swordsman', 'swordmaster'])
    expect(availableActions(makeState({ life }), content).some((o) => o.action.type === 'transcend')).toBe(false)
  })

  it('takes any class at level 25, or any job at level 8 in older lives', () => {
    expect(ready(top('ember', { vocation: { line: ['artisan'] }, jobs: [{ jobId: 'artisan', level: 25 }] }), 'undying_sun')).toBe(true)
    expect(ready(top('ember', { jobs: [{ jobId: 'swordmaster', level: 24 }, { jobId: 'smith', level: 30 }] }), 'undying_sun')).toBe(false)
    const old = { vocation: undefined }
    expect(ready(top('ember', { ...old, jobs: [{ jobId: 'smith', level: 8 }] }), 'undying_sun')).toBe(true)
    expect(ready(top('ember', { ...old, jobs: [{ jobId: 'smith', level: 7 }] }), 'undying_sun')).toBe(false)
  })

  it('pays each gift', () => {
    const gain = (id: string, skill: string, context?: 'duel' | 'expedition') => {
      const life = top(id)
      return combatPower({ ...life, skills: [{ skillId: skill, tier: 'transcendent' }] }, content, context) - combatPower(life, content, context)
    }
    expect(gain('chronicler', 'scribe_of_eternity', 'expedition')).toBe(14)
    expect(gain('chronicler', 'scribe_of_eternity', 'duel')).toBe(0)
    expect(gain('masked_one', 'master_of_masquerades', 'duel')).toBe(14)
    expect(gain('ember', 'undying_sun')).toBe(9)
    const gambler = top('gambler', { gold: 0 })
    const rich = lessonYear({ ...gambler, skills: [{ skillId: 'hand_of_destiny', tier: 'transcendent' }] }, content, 1).life
    expect(rich.gold - lessonYear(gambler, content, 1).life.gold).toBe(40)
  })

  it('warns before another calling closes it', () => {
    const life = makeLife({ age: 40, flags: { path_known_ember: true } })
    expect(callingCloses(life, 'true_immortal')).toBe('Undying Sun')
    expect(callingCloses(life, 'undying_sun')).toBeUndefined()
  })
})
