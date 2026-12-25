// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<Life>, extra: Partial<GameState> = {}) {
  const game = newGame(17, content)
  const state: GameState = { ...game, ...extra, pending: extra.pending ?? [], life: { ...game.life, ...patch } }
  const save = memorySaveStore()
  await save.save(serialize(state))
  const store = createGameStore(save, content, { seedSource: () => 17 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return state
}

describe('race-path UI', () => {
  it('hides mana and study until awakening', async () => {
    await start({
      age: 20,
      magic: { awakened: false, knownSchools: [], awakenRolls: 11 },
      mana: 0,
      manaMax: 0,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    const sheet = screen.getByRole('dialog', { name: 'Train' })
    expect(within(sheet).queryByRole('button', { name: /Train Mana/ })).toBeNull()
    expect(within(sheet).queryByRole('button', { name: /^Study (Flame|Tide|Gale|Stone|Radiance|Umbral|Tempest|Still Water|Serpent)/ })).toBeNull()
    expect(within(sheet).getByRole('button',{name:/Train Magic.*Awaken mana first/}).hasAttribute('disabled')).toBe(true)
    expect(within(sheet).queryByRole('button', { name: /trial/i })).toBeNull()
    expect(within(sheet).queryByRole('progressbar', { name: 'Mana' })).toBeNull()
  })

  it('hides technique-gated event choices before awakening', async () => {
    await start({
      raceId: 'human',
      class: 'commoner',
      age: 8,
      magic: { awakened: false, knownSchools: [], awakenRolls: 3 },
      mana: 0,
      manaMax: 0,
    }, { pending: ['tr_candle'] })
    const card = screen.getByRole('dialog', { name: 'The Unlit Candle' })
    expect(within(card).queryByRole('button', { name: /Light it with a spark/ })).toBeNull()
    expect(within(card).getByRole('button', { name: /Keep looking for the flint/ })).toBeTruthy()
  })

  it('shows class for a human and form name for an evolved slime', async () => {
    await start({ raceId: 'human', class: 'noble', standing: { verdane: 40 } })
    expect(screen.getByRole('heading', { level: 1 }).parentElement?.textContent).toContain('Noble ·')
    cleanup()
    const form = content.evolutions.find((entry) => entry.raceId === 'slime')!
    await start({
      raceId: 'slime',
      class: undefined,
      evolution: { stage: form.stage, form: form.id, guise: Boolean(form.guise) },
    })
    expect(screen.getByRole('heading', { level: 1 }).parentElement?.textContent).toContain(`${form.name} ·`)
  })

  it('offers Bud in the People sheet for a stage-one slime', async () => {
    await start({
      raceId: 'slime',
      class: undefined,
      age: 20,
      evolution: { stage: 1, form: 'slime_ooze', guise: false },
    })
    fireEvent.click(screen.getByRole('button', { name: 'People' }))
    const sheet = screen.getByRole('dialog', { name: 'People' })
    expect(within(sheet).getByRole('button', { name: /^Bud/ })).toBeTruthy()
  })
})
