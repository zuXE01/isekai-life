import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content'
import type { GameEvent, Outcome } from '../src/schemas/content'

const content = loadContent()
type Choice = GameEvent['choices'][number]
const branches = (choice: Choice): Outcome[] =>
  [...(choice.outcomes ?? []), choice.success, choice.failure].filter((branch): branch is Outcome => Boolean(branch))

describe('every card is worth answering', () => {
  it('tells the player what happened after every answer', () => {
    const silent = content.events.flatMap((event) =>
      event.choices.filter((choice) => branches(choice).some((branch) => !branch.log)).map((choice) => `${event.id}: ${choice.label}`))
    expect(silent).toEqual([])
  })

  it('never prints the same card text under two ids', () => {
    const seen = new Map<string, string>()
    const copies = content.events.flatMap((event) => {
      const first = seen.get(event.text)
      seen.set(event.text, event.id)
      return first ? [`${event.id} copies ${first}`] : []
    })
    expect(copies).toEqual([])
  })

  // Losing coin as a consequence (a fine, a theft) is not a price: whoever has nothing simply loses nothing.
  const losses = (id: string) => id.startsWith('dilemma_') || id === 'society_debt' || id === 'tr_shadow_thief'

  it('only offers a certain price to someone who can pay it', () => {
    const unpaid = content.events.flatMap((event) => event.choices.flatMap((choice) => {
      if (choice.check || losses(event.id)) return []
      const costs = (choice.outcomes ?? []).map((outcome) => -(outcome.effects?.gold ?? 0))
      const price = costs.length ? Math.min(...costs) : 0
      return price > 0 && (choice.requires?.minGold ?? 0) < price ? [`${event.id}: ${choice.label} (${price})`] : []
    }))
    expect(unpaid).toEqual([])
  })

  it('always leaves an answer that costs nothing', () => {
    const stuck = content.events
      .filter((event) => event.choices.every((choice) => (choice.requires?.minGold ?? 0) > 0))
      .map((event) => event.id)
    expect(stuck).toEqual([])
  })
})
