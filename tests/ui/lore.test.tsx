// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import Journal from '../../src/ui/components/Journal'

afterEach(cleanup)
const c = loadContent()
it('opens a Lore tab that shows what you know and hides what you do not', () => {
  const g = newGame(4, c, undefined, 'human')
  render(<Journal game={{ ...g, life: { ...g.life, kingdom: 'verdane', origin: { ...g.life.origin, kingdom: 'verdane' } } }} content={c} close={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button', { name: 'Lore' }))
  const text = screen.getByRole('dialog', { name: 'Journal' }).textContent!
  expect(text).toContain('Kingdoms · 1/6')
  expect(text).toContain('A green, settled heartland')
  expect(text).toContain('Ashmoor')
  expect(text).not.toContain('A volcanic borderland')
  expect(text).not.toContain('Ashen King')
  expect(text).toContain('30 still to find')
})
