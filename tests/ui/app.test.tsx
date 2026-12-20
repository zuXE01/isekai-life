// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { memorySaveStore } from '../../src/platform/save'
import type { SaveStore } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'
import { openChoice } from '../helpers/fixtures'

afterEach(cleanup)

const content = loadContent()
const make = () => {
  const store = createGameStore(memorySaveStore(), content, { seedSource: () => 42 })
  return store
}

async function ready(show = true) {
  const store = make()
  await store.getState().init()
  if (show) render(<App store={store} content={content} />)
  return store
}

describe('App', () => {
  it('shows a loading state before init', () => {
    render(<App store={make()} content={content} />)
    expect(screen.getByText(/loading/i)).toBeTruthy()
  })

  it('renders Age +1 and increments age on click', async () => {
    const store = await ready()
    const age0 = store.getState().game!.life.age
    expect(screen.getByRole('button', { name: 'Age +1' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Age +1' }))
    await waitFor(() => expect(store.getState().game!.life.age).toBeGreaterThan(age0))
    expect(screen.getByTestId('age').textContent).toContain(String(store.getState().game!.life.age))
  })

  it('shows a pending event, disables Age +1, and closes on choice', async () => {
    const store = await ready(false)
    let guard = 0
    while (store.getState().game!.pending.length === 0 && guard++ < 100) {
      await store.getState().ageUp()
    }
    const g = store.getState().game!
    expect(g.pending.length).toBeGreaterThan(0)
    const ev = content.eventsById.get(g.pending[0])!
    const { findByText } = render(<App store={store} content={content} />)
    expect(await findByText(ev.title)).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Age +1' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: ev.choices[openChoice(g, content)].label }))
    await waitFor(() => expect(store.getState().game!.pending).toEqual(g.pending.slice(1)))
    if (g.pending.length === 1) expect(screen.queryByRole('dialog')).toBeNull()
    else expect(screen.getByRole('dialog').textContent).toContain(content.eventsById.get(g.pending[1])!.title)
  })

  it('shows the ending and New Life when dead', async () => {
    const store = await ready(false)
    let guard = 0
    while (store.getState().status !== 'dead' && guard++ < 5000) {
      const s = store.getState()
      if (s.game!.pending.length > 0) await s.choose(openChoice(s.game!, content))
      else await s.ageUp()
    }
    expect(store.getState().status).toBe('dead')
    const endingId = store.getState().game!.endingId!
    const ending = content.endings.find((e) => e.id === endingId)!
    const { findByText } = render(<App store={store} content={content} />)
    expect((await findByText(ending.title))).toBeTruthy()
    expect(screen.getByRole('button', { name: 'New Life' })).toBeTruthy()
  })

  it('surfaces a save failure and retries the latest in-memory state', async () => {
    let failing = true
    let stored = ''
    const save: SaveStore = {
      load: async () => null,
      save: async (raw) => {
        if (failing) throw new Error('quota')
        stored = raw
      },
      clear: async () => {},
      backup: async () => {},
    }
    const store = createGameStore(save, content, { seedSource: () => 42 })
    await store.getState().init()
    render(<App store={store} content={content} />)
    expect(screen.getByRole('alert').textContent).toContain('Save failed')
    failing = false
    fireEvent.click(screen.getByRole('button', { name: 'Retry save' }))
    await waitFor(() => expect(store.getState().saveError).toBe(false))
    expect(stored).toContain('\"version\":7')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
