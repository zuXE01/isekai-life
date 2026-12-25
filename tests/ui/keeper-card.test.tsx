// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import EventCard from '../../src/ui/components/EventCard'
import { combatPower } from '../../src/engine/combat'
import { partyBonus } from '../../src/engine/people'
import { makeContent, makeEvent, makeLife, makePerson } from '../helpers/fixtures'

afterEach(cleanup)
const content = makeContent()
const life = makeLife({ age: 30, people: [makePerson({ inParty: true, power: 40 })] })
const mine = combatPower(life, content, 'duel') + partyBonus(life)
const show = (power: number) => {
  const event = makeEvent({ choices: [{ id: 'fight', label: 'Fight', fight: { power }, success: { effects: {} }, failure: { effects: {} } }] })
  render(<EventCard event={event} life={life} content={content} onChoose={vi.fn()} />)
  return screen.getByRole('button', { name: /Fight/ }).textContent
}
const warning = 'You will almost certainly die'

it('shows both powers, party included, and warns before a hopeless fight', () => {
  const text = show(600)
  expect(text).toContain(`Their power 600 · yours ${mine}`)
  expect(text).toContain(warning)
})

it('warns from the point where 80 rolls in 100 are deadly', () => {
  // A roll is deadly below power - mine + 20.
  expect(show(mine + 61)).toContain(warning)
  cleanup()
  expect(show(mine + 60)).not.toContain(warning)
})

it('shows the powers without a warning in a fight you can win', () => {
  const text = show(0)
  expect(text).toContain(`Their power 0 · yours ${mine}`)
  expect(text).not.toContain(warning)
})
