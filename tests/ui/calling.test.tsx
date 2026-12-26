// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { CALLING_IDS } from '../../src/engine/ascension'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'
import LifeScreen from '../../src/ui/screens/LifeScreen'
import { accents, effects } from '../../src/ui/calling/effects'
import { nameLines, playCalling } from '../../src/ui/calling/player'
import { playPull } from '../../src/ui/pull'

vi.mock('../../src/ui/calling/player', async (original) => ({ ...await original<object>(), playCalling: vi.fn() }))
vi.mock('../../src/ui/pull', async (original) => ({ ...await original<object>(), playPull: vi.fn() }))

const content = loadContent()
const run = { skip: vi.fn(), stop: vi.fn() }
const waiting: Partial<Life> = {
  age: 30, stats: { str: 75, mag: 85, cha: 20, luk: 20, kar: 0 }, flags: { calling_waiting: true },
  weaponPractice: { sword: { drills: 60, fights: 0 } } as Life['weaponPractice'],
  mastery: { radiance: { rank: 7, progress: 0 } },
}
beforeEach(() => {
  vi.mocked(playCalling).mockReset().mockReturnValue(run)
  vi.mocked(playPull).mockReset().mockReturnValue({ skip: vi.fn(), stop: vi.fn() } as never)
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

async function start(patch: Partial<Life>) {
  const game = newGame(42, content)
  const saved: GameState = { ...game, pending: [], life: { ...game.life, ...patch } }
  const save = memorySaveStore()
  await save.save(serialize(saved))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })

it('has its own effect for every calling', () => {
  expect(Object.keys(effects).sort()).toEqual([...CALLING_IDS].sort())
  expect(Object.keys(accents).sort()).toEqual([...CALLING_IDS].sort())
  expect(new Set(Object.values(effects)).size).toBe(19)
})

it('splits long names into even lines', () => {
  expect(nameLines('Archmage')).toEqual(['Archmage'])
  expect(nameLines('Heart of the World')).toEqual(['Heart of', 'the World'])
  expect(nameLines('Primordial Beast Lord')).toEqual(['Primordial', 'Beast Lord'])
})

it('asks first, then plays the cinematic once and no second pull', async () => {
  const store = await start(waiting)
  expect(screen.getByRole('dialog', { name: 'The world calls you' })).toBeTruthy()
  expect(button(/Accept · Archmage/)).toBeTruthy()
  expect(playCalling).not.toHaveBeenCalled()
  fireEvent.click(button(/Accept · Sword Saint/))
  await waitFor(() => expect(store.getState().game!.life.flags.higher_calling).toBe('Sword Saint'))
  expect(await screen.findByRole('dialog', { name: 'Higher calling · Sword Saint' })).toBeTruthy()
  expect(vi.mocked(playCalling).mock.calls[0].slice(1, 3)).toEqual(['sword_saint', 'Sword Saint'])
  expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull()
  act(() => vi.mocked(playCalling).mock.calls[0][3].reveal())
  expect(screen.getByText('Gain 10 power in duels.')).toBeTruthy()
  fireEvent.click(button('Continue'))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(playPull).not.toHaveBeenCalled()
})

it('closes on Not yet and takes nothing', async () => {
  const store = await start(waiting)
  fireEvent.click(button('Not yet'))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(store.getState().game!.life.flags.higher_calling).toBeUndefined()
  expect(playCalling).not.toHaveBeenCalled()
})

it('warns about a closed pathway', async () => {
  await start({ ...waiting, flags: { calling_waiting: true, path_known_blade_sovereign: true } })
  expect(screen.getAllByText(/closes Sword God/).length).toBe(2)
})

it('shows the name as text when motion is reduced', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  await start(waiting)
  fireEvent.click(button(/Accept · Sword Saint/))
  expect(await screen.findByRole('heading', { name: 'Sword Saint' })).toBeTruthy()
  expect(playCalling).not.toHaveBeenCalled()
  expect(button('Continue')).toBeTruthy()
})

const learned = content.techniques.find((t) => t.tier === 'legendary')!
it.each<[string, string, Partial<Life>, Partial<Life>]>([
  ['an ability pull', 'New ability · ' + learned.name, {}, { acquiredAt: { [learned.id]: 30 } }],
  ['a pathway pull', 'New pathway · Ember', {}, { flags: { calling_waiting: true, path_known_ember: true } }],
  ['a class reveal', 'Your class · Swordmaster', { vocation: { line: ['swordsman'] } }, { vocation: { line: ['swordsman', 'swordmaster'] } }],
])('waits for %s to close before it asks', (_, label, first, then) => {
  const game = newGame(42, content), names = { onAgeUp: vi.fn(), onChoose: vi.fn(), onAct: vi.fn() }
  const before: GameState = { ...game, pending: [], life: { ...game.life, ...waiting, flags: {}, ...first } }
  const after: GameState = { ...before, life: { ...before.life, flags: { calling_waiting: true }, ...then } }
  const { rerender } = render(<LifeScreen game={before} content={content} {...names} />)
  rerender(<LifeScreen game={after} content={content} {...names} />)
  const pull = screen.getByRole('dialog', { name: label })
  expect(screen.queryByRole('dialog', { name: 'The world calls you' })).toBeNull()
  fireEvent(pull, new Event('cancel', { cancelable: true }))
  expect(screen.getByRole('dialog', { name: 'The world calls you' })).toBeTruthy()
})
