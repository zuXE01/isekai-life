import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { masters } from '../../src/content/destiny'
import { cardTags } from '../../src/content/tags'
import { director, storyWeight } from '../../src/engine/director'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { WeaponTypeSchema } from '../../src/schemas/content'

const content = loadContent()
function game(life: Partial<Life> = {}): GameState {
  const state = newGame(83, content, undefined, 'human')
  return { ...state, life: { ...state.life, age: 25, flags: {}, businesses: [], people: [], weaponPractice: undefined, mastery: {}, ...life } }
}
const card = (tags: string[], requires: object = {}) => ({ tags, requires }) as never
const weigh = (life: Partial<Life>, tags: string[], requires?: object) => storyWeight(game(life), content, card(tags, requires))
const magic = { ...game().life.magic, awakened: true }

describe('card steering', () => {
  it.each(content.paths)('favours cards that move $name forward at every step', (path) => {
    for (const step of path.steps) {
      const life = { path: { pathId: path.id, step: step.step, digestion: 50 } }
      for (const tag of step.roleTags) expect(weigh(life, [tag])).toBe(2)
      expect(weigh(life, ['hunted'])).toBe(1)
      expect(weigh({ path: { ...life.path, digestion: 100 } }, [step.roleTags[0]!])).toBe(1)
    }
  })

  it('uses the strongest reason when several apply', () => {
    const path = { pathId: 'chronicler', step: 9, digestion: 0 }
    expect(weigh({ path, flags: { lost_duels: 2 } }, ['study', 'training'])).toBe(3)
  })

  it('answers cold ties on any card about that person', () => {
    const person = { ...newGame(5, content, undefined, 'human').life.people[0]!, role: 'sibling' as const, alive: true, affinity: 10 }
    expect(weigh({ people: [person] }, [], { hasRole: ['sibling'] })).toBe(2)
    expect(weigh({ people: [person] }, [], { hasRole: ['rival'] })).toBe(1)
    expect(weigh({ people: [{ ...person, alive: false }] }, [], { hasRole: ['sibling'] })).toBe(1)
    expect(weigh({ people: [{ ...person, affinity: 60 }] }, [], { hasRole: ['sibling'] })).toBe(1)
  })

  it('brings business cards to owners', () => {
    const owner = { businesses: [{}] as never }
    for (const id of ['business_busy_market', 'business_new_apprentice', 'business_supplier']) {
      expect(storyWeight(game(owner), content, content.eventsById.get(id)!)).toBe(2)
    }
    expect(weigh({}, ['merchant'])).toBe(1)
  })

  it('gives every pathway step at least five random cards an adult can draw', () => {
    const pool = content.events.filter((event) => !event.chainOnly && event.kind !== 'dream' && event.weight > 0 && event.ageRange[1] >= 60)
    for (const path of content.paths) for (const step of path.steps) {
      const matches = pool.filter((event) => event.tags?.some((tag) => step.roleTags.includes(tag)))
      expect(matches.length, `${path.id} step ${step.step}`).toBeGreaterThanOrEqual(5)
    }
  })

  it('tags only real cards, and never favours one that can kill without a fight', () => {
    for (const id of Object.keys(cardTags)) {
      const event = content.eventsById.get(id)
      expect(event, id).toBeDefined()
      expect(event!.tags, id).toEqual(cardTags[id])
      expect(JSON.stringify(event!.choices), id).not.toContain('"death"')
    }
  })
})

describe('teachers', () => {
  it('has a teacher for every weapon', () => {
    expect(WeaponTypeSchema.options.filter((type) => !masters.some((master) => master.discipline === type))).toEqual([])
  })

  it.each(content.schools)('$name brings a teacher at rank two, not at rank one', (school) => {
    const at = (rank: number) => director(game({ magic, mastery: { [school.id]: { rank, progress: 0 } } }).life, content)
    expect(at(1)).toBeUndefined()
    expect(at(2)).toBeDefined()
  })

  it('sends the teacher of the weapon a martial student already uses', () => {
    const life = game({ mastery: { still_water_school: { rank: 2, progress: 0 } }, weaponPractice: { spear: { drills: 3, fights: 0 } } }).life
    expect(director(life, content)).toBe('visit_lesson_darius')
  })

  it('counts ten practices above a single magic rank', () => {
    const life = game({ magic, mastery: { flame: { rank: 1, progress: 0 } }, weaponPractice: { sword: { drills: 10, fights: 0 } } }).life
    expect(director(life, content)).toBe('visit_lesson_kael')
  })
})
