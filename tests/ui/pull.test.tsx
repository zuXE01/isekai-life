// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { loadContent } from '../../src/content'
import { CALLING_IDS } from '../../src/engine/ascension'
import { newGame } from '../../src/engine/life'
import type { GameState } from '../../src/engine/types'
import { createSlots } from '../../src/platform/slots'
import Library from '../../src/ui/Library'
import Abilities from '../../src/ui/components/Abilities'
import LifeScreen from '../../src/ui/screens/LifeScreen'

afterEach(cleanup)
const content = loadContent()
const names = { onAgeUp: vi.fn(), onChoose: vi.fn(), onAct: vi.fn() }
const view = (game: GameState) => <LifeScreen game={game} content={content} {...names}/>
const learn = (game: GameState, ...ids: string[]): GameState => ({ ...game, life: { ...game.life,
  acquiredAt: { ...game.life.acquiredAt, ...Object.fromEntries(ids.map(id => [id, game.life.age])) } } })
const ofTier = (tier: string) => [...content.skills, ...content.techniques].find(a => a.tier === tier && !CALLING_IDS.includes(a.id))!
const pull = (name: string) => screen.queryByRole('dialog', { name: 'New ability · ' + name })

it.each(['legendary', 'mythical', 'unique', 'sovereign', 'divine', 'transcendent'])('plays a pull for a new %s ability', tier => {
  const game = newGame(42, content), ability = ofTier(tier)
  const { rerender } = render(view(game))
  rerender(view(learn(game, ability.id)))
  expect(pull(ability.name)?.textContent).toContain(ability.text)
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  expect(pull(ability.name)).toBeNull()
})

it.each(['common', 'uncommon', 'rare', 'epic'])('plays no pull for a new %s ability', tier => {
  const game = newGame(42, content), ability = ofTier(tier)
  const { rerender } = render(view(game))
  rerender(view(learn(game, ability.id)))
  expect(pull(ability.name)).toBeNull()
  expect(screen.getByRole('button', { name: /Learned/ }).textContent).toContain(ability.name)
})

it('plays several new abilities one after another, rarest last', () => {
  const game = newGame(42, content), low = ofTier('legendary'), high = ofTier('divine')
  const { rerender } = render(view(game))
  rerender(view(learn(game, high.id, low.id)))
  expect(pull(low.name)).toBeTruthy()
  expect(pull(high.name)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  expect(pull(high.name)).toBeTruthy()
})

it('does not replay a pull when a saved life is opened again', () => {
  const ability = ofTier('divine')
  render(view(learn(newGame(42, content), ability.id)))
  expect(pull(ability.name)).toBeNull()
})

it('plays the pull when a goddess gift is chosen', () => {
  localStorage.clear()
  render(<Library slots={createSlots(localStorage)} content={content}/>)
  fireEvent.click(screen.getByRole('button', { name: /Slot 1/ }))
  fireEvent.click(screen.getByRole('button', { name: /Open your eyes/ }))
  const gift = screen.getAllByRole('button', { name: /Choose / })[0]
  const name = gift.textContent!.replace('Choose ', '')
  fireEvent.click(gift)
  expect(pull(name)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
  expect(pull(name)).toBeNull()
  expect(screen.getByRole('button', { name: 'Begin' })).toBeTruthy()
})

it('marks every ability name for its rarity effect', () => {
  const { life } = newGame(42, content)
  life.skills = content.skills.map(s => ({ skillId: s.id, tier: s.tier }))
  life.techniques = content.techniques.map(t => t.id)
  const { container } = render(<Abilities content={content} life={life}/>)
  expect(container.querySelectorAll('[data-ability-tier] .tier-name')).toHaveLength(content.skills.length + content.techniques.length)
})

it('shows a still star in place of the animation with reduced motion', () => {
  const game = newGame(42, content), ability = ofTier('divine')
  const { rerender } = render(<div className="still">{view(game)}</div>)
  rerender(<div className="still">{view(learn(game, ability.id))}</div>)
  expect(pull(ability.name)?.querySelector('.pull-star')).toBeTruthy()
  expect(pull(ability.name)?.querySelector('canvas')).toBeNull()
})
