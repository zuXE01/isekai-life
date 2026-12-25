// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<Life> = {}, extra: Partial<GameState> = {}) {
  const game = newGame(42, content)
  const saved: GameState = { ...game, ...extra, life: { ...game.life, ...patch } }
  const save = memorySaveStore()
  await save.save(serialize(saved))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}

describe('Phase 5B UI', () => {
  it('groups Jobs and Path actions and updates the path line after embodying', async () => {
    const store = await start({
      age: 20,
      gold: 500,
      stats: { str: 50, mag: 50, cha: 50, luk: 50, kar: 0 },
      magic: { awakened: true, knownSchools: ['flame'], awakenRolls: 0 },
      jobs: [{ jobId: 'swordsman', level: 10 }, { jobId: 'mage', level: 5 }],
      focusJob: 'swordsman',
      path: { pathId: 'chronicler', step: 9, digestion: 0 },
      sanity: 100,
    }, { pending: [] })
    expect(screen.getByTestId('path-state').textContent).toContain('Chronicler · Step 9, Ink-Touched · Digestion 0% · Sanity 100')
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    const sheet = within(screen.getByRole('dialog', { name: 'Train' }))
    expect(sheet.getByRole('heading', { name: 'Jobs' })).toBeTruthy()
    expect(sheet.getByRole('heading', { name: 'Path' })).toBeTruthy()
    fireEvent.click(sheet.getByRole('button', { name: 'Embody' }))
    await waitFor(() => expect(screen.getByTestId('path-state').textContent).toContain('Digestion 10%'))

    fireEvent.click(sheet.getByRole('button', { name: /Learn Spellblade/ }))
    await waitFor(() => expect(store.getState().game!.life.jobs.some((job) => job.jobId === 'spellblade' && job.level === 0)).toBe(true))
    fireEvent.click(sheet.getByRole('button', { name: /Focus on Spellblade/ }))
    await waitFor(() => expect(store.getState().game!.life.focusJob).toBe('spellblade'))
  })

  it('shows Appraisal Eye odds on checks', async () => {
    await start({
      age: 20,
      cheatSkill: 'appraisal_eye',
      skills: [{ skillId: 'appraisal_eye', tier: 'unique' }],
    }, { pending: ['path_losing_control'] })
    expect(screen.getByRole('button', { name: /Hold on to your name\(\d+%\)/ })).toBeTruthy()
  })

  it('groups owned vials in Gear', async () => {
    await start({
      age: 20,
      inventory: [{ uid: 'v1', itemId: 'elixir', years: 0, arcane: { pathId: 'chronicler', step: 9 } }],
      nextItemUid: 2,
    }, { pending: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    const sheet = within(screen.getByRole('dialog', { name: 'Gear' }))
    expect(sheet.getByRole('heading', { name: 'Vials' })).toBeTruthy()
    expect(sheet.getByRole('button', { name: 'Drink Chronicler Elixir · Step 9' })).toBeTruthy()
  })
})
