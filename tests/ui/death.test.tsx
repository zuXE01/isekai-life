// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { finishLife } from '../../src/engine/death'
import { newGame } from '../../src/engine/life'
import type { Person } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'
import DeathScreen from '../../src/ui/screens/DeathScreen'

afterEach(cleanup)
const content = loadContent()
const kid = (over: Partial<Person>): Person => ({
  id: 'p80', name: 'Tamsel', sex: 'f', raceId: 'human', role: 'child', bornAt: 30, affinity: 60, alive: true, power: 20, health: 100, inParty: false, traits: [], ambition: null, remembers: [], debt: 0, regard: 60, ...over,
})

async function deadWith(people: Person[]) {
  const g = newGame(42, content)
  const over = finishLife({ ...g, pending: [], life: { ...g.life, raceId: 'human', age: 52, alive: false, deathCause: 'old_age', people } }, content)
  const save = memorySaveStore()
  await save.save(serialize(over))
  const store = createGameStore(save, content, { seedSource: () => 7 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return over
}

describe('Death screen and heirs', () => {
  it('names the generation and continues as a living child', async () => {
    const over = await deadWith([kid({}), kid({ id: 'p81', name: 'Lost', alive: false, diedAt: 40 })])
    expect(screen.getByText(`Generation 1 of the ${over.bloodline.name} line`)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Continue as Lost/ })).toBeNull()
    const buttons = screen.getAllByRole('button').map((b) => b.textContent)
    expect(buttons).toEqual(['Continue as Tamsel (age 22)', 'New Life'])
    fireEvent.click(screen.getByRole('button', { name: 'Continue as Tamsel (age 22)' }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`Tamsel ${over.bloodline.name}`))
    expect(screen.getByText(`You are Tamsel ${over.bloodline.name}, child of ${over.life.name}. The ${over.bloodline.name} line continues.`)).toBeTruthy()
  })
  it('fills names in the ending text', async () => {
    await deadWith([kid({ id: 'p82', name: 'Corin', role: 'spouse', bornAt: -2 })])
    expect(screen.getByText(/beside Corin,/)).toBeTruthy()
  })
})

it('does not offer a revival it cannot give', () => {
  const g = newGame(42, content)
  const game = finishLife({ ...g, pending: [], life: { ...g.life, age: 30, alive: false, deathCause: 'health' } }, content)
  render(<DeathScreen game={game} content={content} onNewLife={() => {}} onContinueAs={() => {}} />)
  expect(screen.queryByRole('button', { name: /Revive/ })).toBeNull()
})
