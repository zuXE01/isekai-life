// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { existsSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { pathOffered } from '../../src/engine/paths'
import type { Life } from '../../src/engine/types'
import EventCard from '../../src/ui/components/EventCard'
import Powers from '../../src/ui/components/Powers'

afterEach(cleanup)
const content = loadContent()
const lifeWith = (patch: Partial<Life> = {}): Life => ({ ...newGame(42, content).life, age: 20, ...patch })
const showEvent = (id: string) => render(
  <EventCard event={content.eventsById.get(id)!} life={lifeWith()} content={content} onChoose={vi.fn()} />)

it('ships a tarot card for every pathway', () => {
  expect(content.paths).toHaveLength(16)
  expect(content.paths.filter((p) => !existsSync(`public/art/tarot/${p.id}.webp`))).toEqual([])
})

it('has an offer that can show each pathway card', () => {
  const offered = new Set(content.events.map(pathOffered).filter(Boolean))
  expect(content.paths.filter((p) => !offered.has(p.id))).toEqual([])
})

it.each([['power_discover_ember', 'Ember', 'ember'], ['power_legacy_deep_roots', 'Deep Roots', 'deep_roots']])(
  'shows the card when %s offers its pathway', (event, name, id) => {
    showEvent(event)
    expect(screen.getByRole('img', { name: `${name} tarot card` }).getAttribute('src')).toContain(`art/tarot/${id}.webp`)
  })

it('leaves other story cards alone', () => {
  showEvent('power_recipe_chronicler_9')
  expect(screen.queryByRole('img', { name: /tarot card/ })).toBeNull()
})

it('shows only the pathway this life found on the Paths tab', () => {
  const open = (life: Life) => {
    render(<Powers life={life} content={content} close={vi.fn()} train={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Paths' }))
  }
  open(lifeWith())
  expect(screen.queryByRole('img', { name: /tarot card/, hidden: true })).toBeNull()
  cleanup()
  open(lifeWith({ flags: { path_known_ember: true } }))
  expect(screen.getAllByRole('img', { name: /tarot card/, hidden: true })).toHaveLength(1)
  cleanup()
  open(lifeWith({ path: { pathId: 'abyss', step: 9, digestion: 0 } }))
  expect(screen.getAllByRole('img', { name: 'Abyss tarot card', hidden: true })).toHaveLength(1)
})
