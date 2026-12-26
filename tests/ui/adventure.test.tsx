// @vitest-environment jsdom
import { existsSync, readdirSync } from 'node:fs'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { memorySaveStore, serialize, type SaveStore } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'
import { PAINTED_DUNGEONS } from '../../src/ui/dungeonArt'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<Life> = {}, save: SaveStore = memorySaveStore()) {
  const g = newGame(42, content)
  const game: GameState = { ...g, pending: [], life: { ...g.life, kingdom: 'verdane', ...patch } }
  await save.save(serialize(game))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}
const strong = { age: 20, health: 100, stats: { str: 100, mag: 0, cha: 10, luk: 10, kar: 0 } }

describe('Adventure sheet', () => {
  it('is closed to children', async () => {
    await start({ age: 14 })
    expect((screen.getByRole('button', { name: 'Adventure' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('offers the Stair both ways, with a warning where it is deadly', async () => {
    const save = memorySaveStore()
    const g = newGame(42, content)
    await save.save(serialize({ ...g, pending: [], world: { ...g.world, flags: { stair_known: true, stair_landing_90: true } }, life: { ...g.life, age: 30, health: 100 } }))
    const store = createGameStore(save, content, { seedSource: () => 42 })
    await store.getState().init()
    render(<App store={store} content={content} />)
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    expect(screen.getByRole('button', { name: /from floor 91/ }).textContent).toContain('You will almost certainly die')
    expect(screen.getByRole('button', { name: /from the top/ }).textContent).not.toContain('almost certainly')
  })
  it('shows the dungeon painting above the dungeon list only', async () => {
    await start(strong)
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    const sheet = screen.getByRole('dialog', { name: 'Adventure' })
    const art = [...sheet.querySelectorAll<HTMLImageElement>('section > img.section-landscape')]
    expect(art.map(i => i.closest('section')?.dataset.section)).toEqual(['Dungeons'])
    expect(art[0].getAttribute('src')).toMatch(/art\/world\/dungeon\.webp$/)
    expect(art[0].alt).toBe('')
    expect(existsSync('public/art/world/dungeon.webp')).toBe(true)
    expect(art[0].compareDocumentPosition(within(sheet).getByRole('button', { name: /^Enter Mossgrave Hollow/ })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  it('shows a dungeon its own painting, on its button and during the dive', async () => {
    await start({ ...strong, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 } })
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    const enter = screen.getByRole('button', { name: /^Enter Mossgrave Hollow/ })
    const src = /art\/world\/dungeons\/mossgrave_hollow\.webp$/
    expect(enter.querySelector('img.dungeon-landscape')?.getAttribute('src')).toMatch(src)
    fireEvent.click(enter)
    const panel = await screen.findByRole('dialog', { name: 'Mossgrave Hollow' })
    expect(panel.querySelector('img.dungeon-landscape')?.getAttribute('src')).toMatch(src)
  })
  it('lists exactly the dungeon paintings that ship, each for a real dungeon', () => {
    const files = readdirSync('public/art/world/dungeons').map(f => f.replace(/\.webp$/, '')).sort()
    expect([...PAINTED_DUNGEONS].sort()).toEqual(files)
    expect(files.filter(id => !content.dungeons.some(d => d.id === id))).toEqual([])
  })
  it('joins a guild, shows the badge and a 3-quest board', async () => {
    await start(strong)
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    const sheet = screen.getByRole('dialog', { name: 'Adventure' })
    expect(within(sheet).getByText(/^Power \d+/)).toBeTruthy()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Join Lantern Guild' }))
    await waitFor(() => expect(screen.getByText('Lantern Guild · rank F · 0 rep')).toBeTruthy())
    const board = within(screen.getByRole('dialog', { name: 'Adventure' })).getAllByRole('button', { name: /^Quest \(/ })
    expect(board).toHaveLength(3)
    fireEvent.click(board[0])
    await waitFor(() => expect(screen.getByLabelText('Action points: 0 of 10')).toBeTruthy())
  })
  it('opens the dive panel, blocks Age +1 and closes on retreat', async () => {
    await start({ ...strong, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 } })
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Adventure' })).getByRole('button', { name: /^Enter Mossgrave Hollow/ }))
    const panel = await screen.findByRole('dialog', { name: 'Mossgrave Hollow' })
    expect(within(panel).getByText('Floor 1')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Age +1' }) as HTMLButtonElement).disabled).toBe(true)
    expect(within(panel).getByRole('status').textContent).toContain('Encounter: Reed Cat.')
    fireEvent.click(within(panel).getByRole('button', { name: /^Retreat with 7 gold/ }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Mossgrave Hollow' })).toBeNull())
    expect((screen.getByRole('button', { name: 'Age +1' }) as HTMLButtonElement).disabled).toBe(false)
  })
  it('shows the dive panel again after a reload', async () => {
    await start({ ...strong, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 }, dive: { dungeonId: 'mossgrave_hollow', floor: 3, loot: 30, xp: 0, items: [] } })
    const panel = screen.getByRole('dialog', { name: 'Mossgrave Hollow' })
    expect(within(panel).getByText('Floor 3')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: /^Go deeper \(floor 4, threat E\)/ })).toBeTruthy()
  })
  it('keeps guild actions out of the Train sheet', async () => {
    await start(strong)
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    const train = screen.getByRole('dialog', { name: 'Train' })
    expect(within(train).queryByRole('button', { name: /^Join / })).toBeNull()
    expect(within(train).queryByRole('button', { name: /^Duel / })).toBeNull()
  })

  it('shows what just happened inside the dive panel, with your power', async () => {
    await start({ ...strong, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 } })
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Adventure' })).getByRole('button', { name: /^Enter Mossgrave Hollow/ }))
    const panel = await screen.findByRole('dialog', { name: 'Mossgrave Hollow' })
    expect(within(panel).getByRole('status').textContent).toContain('Floor 1 cleared')
    expect(within(panel).getByText(/Power \d+/)).toBeTruthy()
  })
  it('shows the result of a quest inside the Adventure sheet', async () => {
    await start({ ...strong, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 }, questBoard: [{ templateId: 'granary_rats', rank: 'F' }] })
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    const sheet = screen.getByRole('dialog', { name: 'Adventure' })
    expect(within(sheet).queryByRole('status')).toBeNull()
    fireEvent.click(within(sheet).getByRole('button', { name: /^Quest \(F\)/ }))
    await waitFor(() => expect(within(screen.getByRole('dialog', { name: 'Adventure' })).getByRole('status').textContent).toMatch(/Rats in the Granary/))
  })
  it('shows your deepest floor on a dungeon you have been down', async () => {
    await start({ ...strong, guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 }, deepestFloor: { mossgrave_hollow: 7 } })
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    expect(within(screen.getByRole('dialog', { name: 'Adventure' })).getByRole('button', { name: /^Enter Mossgrave Hollow \(floor 6 · best 7\)/ })).toBeTruthy()
  })
})

