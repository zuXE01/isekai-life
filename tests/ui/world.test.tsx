// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function startLife() {
  const game = newGame(733, content)
  const state = {
    ...game,
    life: {
      ...game.life,
      age: 20,
      kingdom: 'verdane',
      origin: { ...game.life.origin, kingdom: 'verdane' },
      standing: Object.fromEntries(content.kingdoms.map((kingdom) => [kingdom.id, 40])),
      gold: 10000,
      actionPoints: 3,
      seenEvents: ['world_arrive_ashmoor', 'world_arrive_verdane'],
    },
  }
  const save = memorySaveStore()
  await save.save(serialize(state))
  const store = createGameStore(save, content, { seedSource: () => 733 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}

describe('World sheet', () => {
  it('fits five text-labelled footer actions in the five-column row', async () => {
    await startLife()
    const row = document.querySelector('.footer-buttons.footer-row-5')
    expect(row).toBeTruthy()
    expect(within(row as HTMLElement).getAllByRole('button').map((button) => button.textContent?.trim())).toEqual([
      'Train', 'Adventure', 'People', 'Gear', 'World',
    ])
  })

  it('updates the kingdom header on travel and lists the first purchase as home', async () => {
    await startLife()
    fireEvent.click(screen.getByRole('button', { name: 'World' }))
    const sheet = screen.getByRole('dialog', { name: 'World' })
    fireEvent.click(within(sheet).getByRole('button', { name: /Travel to Ashmoor/ }))
    await waitFor(() => expect(screen.getByTestId('world-location').textContent).toContain('Ashmoor'))

    fireEvent.click(within(sheet).getByRole('button', { name: /Travel to Verdane/ }))
    await waitFor(() => expect(screen.getByTestId('world-location').textContent).toContain('Verdane'))
    fireEvent.click(within(sheet).getByRole('button', { name: /Buy Room above a Bakery/ }))
    await waitFor(() => expect(within(sheet).getByRole('list', { name: 'Holdings' }).textContent).toContain('Room above a Bakery (home, level 0)'))
  })
})
