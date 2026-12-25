import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { applyEffects } from '../../src/engine/effects'
import { finishLife, pickEnding } from '../../src/engine/death'
import { newGame } from '../../src/engine/life'
import { epitaph } from '../../src/engine/memory'
import { makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()
const memory = (text: string, extra = {}) => ({ id: text, age: 20, text, tags: [], weight: 2, ...extra })
const tell = (text: string, extra = {}) => epitaph(makeLife({ name: 'Ari', memories: [memory(text, extra)] }), content)

describe('epitaph wording', () => {
  it('quotes first-person memories without doubling the punctuation', () => {
    const text = tell('I wrote down the part nobody else saw.')
    expect(text).toContain('“I wrote down the part nobody else saw.”')
    expect(text).not.toMatch(/[.!?]\./)
  })
  it('retells second-person memories in the third person', () => {
    expect(tell('You introduced soap to this world.')).toContain('They introduced soap to this world.')
    expect(tell('Your orchard paid for a new aqueduct.')).toContain('Their orchard paid for a new aqueduct.')
  })
  it('works a short phrase into a sentence', () => {
    expect(tell('the final chime')).toMatch(/\w the final chime[.,]/)
  })
  it('leaves out inherited and trivial memories', () => {
    expect(tell('You introduced soap to this world.', { inherited: true })).not.toContain('soap')
    expect(tell('You joined Verdane Lanternwake.', { weight: 1 })).not.toContain('Lanternwake')
  })
  it('reads cleanly for every memory in the game', () => {
    const texts = new Set<string>()
    const walk = (value: unknown): void => {
      if (!value || typeof value !== 'object') return
      const { remember } = value as { remember?: { text: string; weight: number } }
      if (remember && remember.weight >= 2) texts.add(remember.text)
      Object.values(value).forEach(walk)
    }
    walk(content.events)
    expect(texts.size).toBeGreaterThan(50)
    for (const text of texts) {
      const result = tell(text)
      expect(result, text).not.toMatch(/[.!?]\.|\b(?:You|Your)\b/)
      // A phrase dropped into a sentence must not be a whole sentence missing its full stop.
      if (!/[.!?]$/.test(text)) expect(text).not.toMatch(/^(?:You|Your|Every|For|The \w+ \w+(?:ed|t|pt)) /)
    }
  })
})

describe('epitaph milestones', () => {
  it('names the spouse and children', () => {
    const text = epitaph(makeLife({ name: 'Ari', people: [
      makePerson({ id: 'p1', name: 'Lira', role: 'spouse', alive: false }),
      makePerson({ id: 'p2', name: 'Tom', role: 'child' }),
      makePerson({ id: 'p3', name: 'Ayla', role: 'child' }),
    ] }), content)
    expect(text).toContain('They married Lira and raised Tom and Ayla.')
  })
  it('records a high guild rank and a conquered dungeon', () => {
    const guildId = content.guilds[0]!.id
    expect(epitaph(makeLife({ guild: { guildId, rank: 'A', reputation: 0 } }), content)).toContain('rank A')
    expect(epitaph(makeLife({ guild: { guildId, rank: 'E', reputation: 0 } }), content)).not.toContain('rank E')
    expect(epitaph(makeLife({ flags: { conquered_cinderdeep: true, conquered_any: true } }), content)).toContain('conquered Cinderdeep')
  })
  it('puts milestones before smaller memories', () => {
    const life = makeLife({
      people: [makePerson({ name: 'Lira', role: 'spouse' })],
      flags: { conquered_cinderdeep: true },
      memories: [memory('the final chime'), memory('the tour'), memory('room in the atlas')],
    })
    const text = epitaph(life, content)
    expect(text).toContain('Lira')
    expect(text).toContain('Cinderdeep')
  })
})

describe('epitaph background', () => {
  it('uses the class at birth, not the class at death', () => {
    for (let i = 0; i < 20; i++) {
      const life = makeLife({ id: `life-${i}`, class: 'commoner', origin: { earthDeath: 'x', kingdom: 'highvale', class: 'merchant' } })
      const opener = epitaph(life, content)
      const commoner = content.epitaphs.openers.commoner!.map(line => line.replace('{name}', life.name))
      expect(commoner.some(line => opener.startsWith(line))).toBe(false)
    }
  })
  it('stores the birth class on a new life', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { life } = newGame(seed, content)
      expect(life.origin.class).toBe(life.class)
    }
  })
  it('varies the closing line between lives', () => {
    const closers = new Set(Array.from({ length: 60 }, (_, i) => epitaph(makeLife({ id: `life-${i}` }), content).split(/(?<=[.!?”]) /).at(-1)))
    expect(closers.size).toBeGreaterThanOrEqual(5)
  })
})

it('writes clean chronicle lines when a memory is made', () => {
  const add = (text: string) => applyEffects(makeLife(), { remember: { id: 'm', text, tags: [], weight: 2 } }, content).logs.join(' ')
  expect(add('the final chime')).toBe('You will remember the final chime.')
  expect(add('I wrote down the part nobody else saw.')).toBe('You will remember this. “I wrote down the part nobody else saw.”')
})

describe('endings fit the whole life', () => {
  const die = (flags: Record<string, boolean>, extra = {}) =>
    pickEnding(makeLife({ age: 66, alive: false, deathCause: 'old_age', flags, ...extra }), content).id
  it('buying the inn still counts when nothing bigger happened', () => {
    expect(die({ ending_tavern_keeper: true, owns_inn: true })).toBe('tavern_keeper')
  })
  it('a greater achievement beats the inn', () => {
    expect(die({ ending_tavern_keeper: true, conquered_any: true })).toBe('conqueror_of_the_depths')
  })
  it('closes with the ending the player got, not an earlier unlocked one', () => {
    for (let i = 0; i < 20; i++) {
      const life = makeLife({ id: `life-${i}`, age: 66, alive: false, deathCause: 'old_age', flags: { ending_tavern_keeper: true, conquered_any: true } })
      const done = finishLife(makeState({ life }), content)
      expect(done.endingId).toBe('conqueror_of_the_depths')
      for (const line of content.epitaphs.closers.tavern_keeper!) expect(done.life.epitaph).not.toContain(line)
    }
  })
  it('surviving the last adventure does not mean vanishing on it', () => {
    const event = content.eventsById.get('elder_last_adventure')!
    expect(event.choices[0]!.success?.effects.unlockEnding).toBeUndefined()
    expect(pickEnding(makeLife({ age: 70, alive: false, deathCause: 'last_adventure' }), content).id).toBe('last_adventure')
  })
})
