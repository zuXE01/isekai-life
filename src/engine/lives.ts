import { personAge } from './people'
import type { Content, GameState, Life, Person } from './types'
import type { Rng } from './rng'

const TRAIT_NEWS: Record<'success' | 'failure', string> = {
  success: '{person} reached a long-held ambition: {ambition}.',
  failure: '{person} let go of an ambition: {ambition}.',
}

function approach(from: number, to: number, amount: number): number {
  return from < to ? Math.min(to, from + amount) : Math.max(to, from - amount)
}

export function secretEnemies(life: Life): Person[] {
  return life.people.filter((person) => person.alive && person.regard < person.affinity - 40)
}

/** Reactions to a visible rise in class or rank. */
export function reactToRise(life: Life, amount = 5): Life {
  return {
    ...life,
    people: life.people.map((person) => person.alive && person.traits.includes('jealous')
      ? { ...person, regard: Math.max(-100, person.regard - amount) }
      : person),
  }
}

/** Advance private regard and each living adult's ambition over a number of years. */
export function peopleStep(state: GameState, content: Content, rng: Rng, years: number, maxNews = 2): GameState {
  let people = state.life.people.map((person) => ({ ...person }))
  const news: GameState['news'] = []
  for (let year = 0; year < years; year++) {
    people = people.map((person) => {
      if (!person.alive) return person
      const regard = person.traits.includes('cunning') ? person.regard : approach(person.regard, person.affinity, 2)
      if (!person.ambition || person.ambition.outcome || personAge(state.life, person) < 15) return { ...person, regard }
      const text = content.ambitions.find((entry) => entry.kind === person.ambition!.kind)
      if (rng.chance(person.traits.includes('reckless') ? 0.05 : 0.02)) {
        const line = text?.failure[rng.int(0, Math.max(0, (text?.failure.length ?? 1) - 1))] ?? TRAIT_NEWS.failure
        if (news.length < maxNews) news.push({ year: state.world.year + year + 1, text: line.replace('{person}', person.name).replace('{ambition}', person.ambition.kind) })
        return { ...person, regard, ambition: { ...person.ambition, outcome: 'failure' } }
      }
      const gained = rng.int(3, 8) + Math.floor(person.power / 30) + (person.traits.includes('ambitious') ? 3 : 0)
      const progress = person.ambition.progress + gained
      if (progress >= 100) {
        const line = text?.success[rng.int(0, Math.max(0, (text?.success.length ?? 1) - 1))] ?? TRAIT_NEWS.success
        if (news.length < maxNews) news.push({ year: state.world.year + year + 1, text: line.replace('{person}', person.name).replace('{ambition}', person.ambition.kind) })
        return {
          ...person, regard, power: Math.min(150, person.power + 20),
          ambition: { ...person.ambition, progress, outcome: 'success' },
        }
      }
      return { ...person, regard, ambition: { ...person.ambition, progress } }
    })
  }
  return {
    ...state,
    life: { ...state.life, people },
    news: [...state.news, ...news].slice(-12),
  }
}
