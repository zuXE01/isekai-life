// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<GameState['life']> = {}) {
  const save = memorySaveStore()
  const game = newGame(42, content)
  await save.save(serialize({
    ...game,
    pending: [],
    life: {
      ...game.life,
      kingdom: 'verdane',
      age: 20,
      gold: 200,
      guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 },
      stats: { ...game.life.stats, str: 100 },
      ...patch,
    },
  }))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}

describe('Gear sheet', () => {
  it('lists shop stock, buys and equips a weapon, and updates power and results', async () => {
    const store = await start()
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    const sheet = screen.getByRole('dialog', { name: 'Gear' })
    expect(within(sheet).getByRole('button', { name: /Buy Ironleaf Short Sword \(25 gold\)/ })).toBeTruthy()
    fireEvent.click(within(sheet).getByRole('button', { name: /Buy Ironleaf Short Sword/ }))
    await waitFor(() => expect(store.getState().game!.life.inventory).toHaveLength(1))
    expect(within(screen.getByRole('dialog', { name: 'Gear' })).getByText(/175 gold/)).toBeTruthy()
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Gear' })).getByRole('button', { name: 'Equip Ironleaf Short Sword' }))
    await waitFor(() => expect(store.getState().game!.life.equipped.weapon).toBe('i1'))
    expect(within(screen.getByRole('dialog', { name: 'Gear' })).getByText(/Power 14/)).toBeTruthy()
    expect(within(screen.getByRole('dialog', { name: 'Gear' })).getByRole('status').textContent).toContain('You equipped Ironleaf Short Sword.')
  })

  it('shows found items and boss actions in the dive panel, with a full-width age button', async () => {
    await start({
      dive: { dungeonId: 'mossgrave_hollow', floor: 4, loot: 10, xp: 0, items: ['healing_draught'] },
    })
    const panel = screen.getByRole('dialog', { name: 'Mossgrave Hollow' })
    expect(within(panel).getByText('Found: Healing Draught')).toBeTruthy()
    expect(within(panel).getByText('the Fungal Matron')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: /^Fight the Fungal Matron/ })).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Age +1' }) as HTMLButtonElement).className).toContain('age-plate')
  })
})
