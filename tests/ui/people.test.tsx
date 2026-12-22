// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState, Life, Person } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<Life> = {}, extra: Partial<GameState> = {}) {
  const g = newGame(42, content)
  const game: GameState = { ...g, pending: [], ...extra, life: { ...g.life, ...patch } }
  const save = memorySaveStore()
  await save.save(serialize(game))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return { store, game }
}
const pal = (over: Partial<Person> = {}): Person => ({
  id: 'p90', name: 'Merrit', sex: 'f', raceId: 'human', role: 'friend', bornAt: 0, affinity: 45, alive: true, power: 40, health: 100, inParty: false, traits: [], ambition: null, remembers: [], debt: 0, regard: 45, ...over,
})
const adult = { age: 20, health: 100, stats: { str: 100, mag: 0, cha: 10, luk: 10, kar: 0 } }

describe('names on screen', () => {
  it('shows the family name in the header', async () => {
    const { game } = await start()
    expect(game.bloodline.name).not.toBe('')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`${game.life.name} ${game.bloodline.name}`)
  })
  it('shows the given name alone for a line with no surname', async () => {
    const { game } = await start({}, { bloodline: { name: '', generation: 1, inheritedBonus: {}, ancestors: [] } })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(game.life.name)
  })
  it('fills {friend} in an event with the friend’s name', async () => {
    await start({ ...adult, people: [pal()] }, { pending: ['people_friend_in_trouble'] })
    const card = screen.getByRole('dialog', { name: 'A Friend in Debt' })
    expect(within(card).getByText(/^Merrit owes money/)).toBeTruthy()
  })
})

describe('People sheet', () => {
  it('is disabled during a dive', async () => {
    await start({ ...adult, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 }, dive: { dungeonId: 'mossgrave_hollow', floor: 1, loot: 5, xp: 0, items: [] } })
    expect((screen.getByRole('button', { name: 'People' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('lists the roster, and Talk spends a point and says what happened', async () => {
    await start({ ...adult, people: [pal({ inParty: true })] })
    fireEvent.click(screen.getByRole('button', { name: 'People' }))
    const sheet = screen.getByRole('dialog', { name: 'People' })
    const roster = within(sheet).getByRole('list')
    expect(within(roster).getByText('Merrit · friend · age 20 · affinity 45 · in party')).toBeTruthy()
    fireEvent.click(within(sheet).getByRole('button', { name: /^Talk with Merrit/ }))
    await waitFor(() => expect(screen.getByLabelText('Action points: 2 of 10')).toBeTruthy())
    expect(within(screen.getByRole('dialog', { name: 'People' })).getByRole('status').textContent).toMatch(/You spent time with Merrit\./)
  })
  it('offers only Meet someone to a life with nobody in it', async () => {
    await start({ ...adult, people: [] })
    fireEvent.click(screen.getByRole('button', { name: 'People' }))
    const sheet = screen.getByRole('dialog', { name: 'People' })
    expect(within(sheet).getAllByRole('button').map((b) => b.textContent)).toEqual(['Close', 'Meet someone · 1 AP'])
  })
  it('shows the party bonus on the dive panel', async () => {
    await start({ ...adult, people: [pal({ inParty: true, power: 40 })], guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 }, dive: { dungeonId: 'mossgrave_hollow', floor: 1, loot: 5, xp: 0, items: [] } })
    const panel = screen.getByRole('dialog', { name: 'Mossgrave Hollow' })
    expect(within(panel).getByText(/Power \d+ \(\+10 party\)/)).toBeTruthy()
  })
})
