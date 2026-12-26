// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { Life } from '../../src/engine/types'
import { NewPathPull } from '../../src/ui/components/TarotPull'
import { accents, effects } from '../../src/ui/tarot/effects'
import { playTarot } from '../../src/ui/tarot/player'

vi.mock('../../src/ui/tarot/player', () => ({ playTarot: vi.fn() }))

const content = loadContent()
const base: Life = { ...newGame(42, content).life, age: 20 }
const found = (id: string): Life => ({ ...base, flags: { ...base.flags, [`path_known_${id}`]: true } })
const motion = (on: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: on }))
const run = { skip: vi.fn(), stop: vi.fn() }

beforeEach(() => { vi.mocked(playTarot).mockReset().mockReturnValue(run); run.skip.mockReset(); run.stop.mockReset(); motion(true) })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

/** Shows a life, then the same life after it finds a pathway. */
function find(id: string) {
  const view = render(<NewPathPull life={base} content={content} />)
  expect(screen.queryByRole('dialog')).toBeNull()
  view.rerender(<NewPathPull life={found(id)} content={content} />)
  return view
}
const events = () => vi.mocked(playTarot).mock.calls[0][3]

it('has its own effect for every pathway', () => {
  const ids = content.paths.map((p) => p.id).sort()
  expect(Object.keys(effects).sort()).toEqual(ids)
  expect(Object.keys(accents).sort()).toEqual(ids)
  expect(new Set(Object.values(effects)).size).toBe(16)
})

it('plays the pathway pull when one is found, then closes on Continue', () => {
  const view = find('ember')
  expect(screen.getByRole('dialog', { name: 'New pathway · Ember' })).toBeTruthy()
  expect(vi.mocked(playTarot).mock.calls[0][1]).toBe('ember')
  expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull()
  act(() => events().reveal())
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(run.stop).toHaveBeenCalled()
  view.rerender(<NewPathPull life={{ ...found('ember'), age: 21 }} content={content} />)
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('skips on a tap', () => {
  find('abyss')
  fireEvent.click(screen.getByRole('dialog'))
  expect(run.skip).toHaveBeenCalled()
})

it('shows the still card when motion is reduced', () => {
  motion(false)
  find('deep_roots')
  expect(playTarot).not.toHaveBeenCalled()
  expect(screen.getByRole('img', { name: 'Deep Roots tarot card' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy()
})

it('shows the still card when the device cannot draw the effect', () => {
  find('gambler')
  act(() => events().fail())
  expect(screen.getByRole('img', { name: 'Gambler tarot card' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy()
})

it('does not replay for a pathway a loaded life already has', () => {
  const view = render(<NewPathPull life={found('ember')} content={content} />)
  expect(screen.queryByRole('dialog')).toBeNull()
  view.rerender(<NewPathPull life={{ ...found('abyss'), id: 'another-life' }} content={content} />)
  expect(screen.queryByRole('dialog')).toBeNull()
})
