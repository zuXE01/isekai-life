// @vitest-environment jsdom
import { existsSync } from 'node:fs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'
import DungeonSplash from '../../src/ui/components/DungeonSplash'

afterEach(cleanup)
const content = loadContent()
const g = newGame(42, content)
const at = (dungeonId?: string, floor = 1, patch: Partial<Life> = {}): Life =>
  ({ ...g.life, ...patch, dive: dungeonId ? { dungeonId, floor, loot: 0, xp: 0, items: [] } : undefined })
const show = (life: Life) => <DungeonSplash life={life} content={content} />
const splash = () => screen.queryByRole('dialog')
const named = content.dungeons.filter(d => content.bosses.some(b => b.dungeon === d.id))
const others = content.dungeons.filter(d => !named.includes(d))

describe('dungeon splash', () => {
  it('ships one picture for each of the 16 dungeons', () => {
    expect(content.dungeons).toHaveLength(16)
    expect(content.dungeons.filter(d => !existsSync(`public/art/splash/${d.id}.png`)).map(d => d.id)).toEqual([])
  })
  it.each(named.map(d => [d.id, d] as const))('shows the last boss of %s on reaching its floor, once', (id, dungeon) => {
    const boss = content.bosses.find(b => b.dungeon === id && b.floor === dungeon.floors)!
    const view = render(show(at(id, dungeon.floors - 2)))
    expect(splash()).toBeNull()
    view.rerender(show(at(id, dungeon.floors - 1)))
    expect(splash()!.querySelector('img')!.getAttribute('src')).toContain(`art/splash/${id}.png`)
    expect(screen.getByRole('heading').textContent!.toLowerCase()).toBe(boss.name.toLowerCase())
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(splash()).toBeNull()
    view.rerender(show(at(id, dungeon.floors - 1, { health: 12 })))
    expect(splash()).toBeNull()
  })
  it.each(others.map(d => [d.id, d] as const))('shows %s on going in, and not on each floor', (id, dungeon) => {
    const view = render(show(at()))
    view.rerender(show(at(id, 1)))
    expect(splash()!.querySelector('img')!.getAttribute('src')).toContain(`art/splash/${id}.png`)
    expect(screen.getByRole('heading').textContent).toBe(dungeon.name)
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    view.rerender(show(at(id, 2)))
    expect(splash()).toBeNull()
  })
  it('stays away on entering a named dungeon, at its lesser bosses and once the last boss is beaten', () => {
    const view = render(show(at()))
    view.rerender(show(at('mossgrave_hollow', 1)))
    expect(splash()).toBeNull()
    view.rerender(show(at('mossgrave_hollow', 4)))
    expect(splash()).toBeNull()
    view.rerender(show(at('mossgrave_hollow', 14, { flags: { ...g.life.flags, boss_mossgrave_hollow_15: true } })))
    expect(splash()).toBeNull()
  })
  it('does not replay when a saved dive or another life is opened', () => {
    const view = render(show(at('mossgrave_hollow', 14)))
    expect(splash()).toBeNull()
    view.rerender(show(at('endless_stair', 3, { id: 'someone-else' })))
    expect(splash()).toBeNull()
  })
  it('opens over the dive when you go down the Stair, and gives way to it', async () => {
    const save = memorySaveStore()
    const game: GameState = { ...g, pending: [], world: { ...g.world, flags: { stair_known: true } },
      life: { ...g.life, age: 30, health: 100, stats: { str: 100, mag: 100, cha: 10, luk: 10, kar: 0 } } }
    await save.save(serialize(game))
    const store = createGameStore(save, content, { seedSource: () => 42 })
    await store.getState().init()
    render(<App store={store} content={content} />)
    fireEvent.click(screen.getByRole('button', { name: 'Adventure' }))
    fireEvent.click(screen.getByRole('button', { name: /^Go down the Endless Stair/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull()
    expect(screen.getByRole('button', { name: /^Retreat/ })).toBeTruthy()
  })
})
