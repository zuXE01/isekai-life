// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { evolveClass } from '../../src/engine/vocation'
import Journal from '../../src/ui/components/Journal'
import Powers from '../../src/ui/components/Powers'
import LifeScreen from '../../src/ui/screens/LifeScreen'

afterEach(cleanup)
const c = loadContent()
function game(over: Partial<Life> = {}, level = 1): GameState {
  const g = newGame(42, c)
  g.pending = []
  g.life = { ...g.life, age: 12, vocation: { line: ['swordsman'] }, jobs: [{ jobId: 'swordsman', level }], focusJob: 'swordsman',
    career: { version: 1, combat: 'swordsman', bank: {} }, ...over }
  return g
}
const screenOf = (g: GameState, onAct = vi.fn(), busy = false) =>
  <LifeScreen game={g} content={c} onAgeUp={vi.fn()} onChoose={vi.fn()} onAct={onAct} busy={busy}/>
const reveal = () => screen.queryByRole('dialog', { name: /Your class/ })

it('reveals the class at the ceremony with its trait and both answers', () => {
  const act = vi.fn()
  render(screenOf(game({ vocation: { line: ['swordsman'], ceremony: true } }), act))
  expect(reveal()!.textContent).toMatch(/Swordsman.*steady blade.*\+4 power in duels/i)
  fireEvent.click(screen.getByRole('button', { name: /Ask again/ }))
  expect(act).toHaveBeenCalledWith({ type: 'reroll_class' })
  fireEvent.click(screen.getByRole('button', { name: /Accept/ }))
  expect(act).toHaveBeenCalledWith({ type: 'keep_class' })
})
it('cannot be dismissed without an answer and offers no second reroll', () => {
  render(screenOf(game({ vocation: { line: ['swordsman'], ceremony: true, rerolled: true } })))
  fireEvent(reveal()!, new Event('cancel', { cancelable: true }))
  expect(reveal()).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Ask again/ })).toBeNull()
})
it('shows no ceremony once the class is kept, or for an older life', () => {
  render(screenOf(game()))
  expect(reveal()).toBeNull()
  cleanup()
  render(screenOf(game({ vocation: undefined })))
  expect(reveal()).toBeNull()
})
it('plays a reveal when the class evolves', () => {
  const g = game({}, 10)
  const { rerender } = render(screenOf(g))
  rerender(screenOf({ ...g, life: evolveClass(g.life, 'swordmaster', c) }))
  expect(reveal()!.textContent).toContain('Swordmaster')
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  expect(reveal()).toBeNull()
})
it('points to Train when an evolution is ready, and lists every form there', () => {
  const act = vi.fn(), g = game({ age: 20, stats: { str: 60, mag: 0, cha: 0, luk: 0, kar: 10 } }, 10)
  render(screenOf(g, act))
  fireEvent.click(screen.getByRole('button', { name: /can evolve/i }))
  const sheet = screen.getByRole('dialog', { name: /train/i })
  expect(within(sheet).getByRole('button', { name: /Evolve into Paladin.*Needs/ })).toHaveProperty('disabled', true)
  const ready = within(sheet).getByRole('button', { name: /Evolve into Swordmaster/ })
  expect(ready.textContent).toContain('+6 power in duels')
  fireEvent.click(ready)
  expect(act).toHaveBeenCalledWith({ type: 'evolve_class', job: 'swordmaster' })
  expect(within(sheet).queryByRole('button', { name: /Learn Mage/ })).toBeNull()
})
it('shows the whole tree in Powers and the Journal', () => {
  const g = game({}, 10)
  render(<Powers life={g.life} content={c} close={vi.fn()} train={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button', { name: 'Classes' }))
  expect(screen.getByRole('dialog').textContent).toMatch(/Swordsman · Level 10.*Paladin.*Needs Charm 35, karma 20/s)
  cleanup()
  render(<Journal game={g} content={c} close={vi.fn()}/>)
  fireEvent.click(screen.getByRole('button', { name: 'Classes' }))
  expect(screen.getByRole('dialog').textContent).toMatch(/Nameless Blade/)
})
