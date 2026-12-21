// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { makeState } from '../helpers/fixtures'
import LifeScreen from '../../src/ui/screens/LifeScreen'

it('opens the full heraldry and job budget from the shield',()=>{
  const game=makeState()
  game.life.jobs=[{jobId:'mage',level:4},{jobId:'bard',level:1}]
  const view=render(<LifeScreen game={game} content={loadContent()} onAct={vi.fn()} onAgeUp={vi.fn()} onChoose={vi.fn()}/>)
  fireEvent.click(view.getByRole('button',{name:'Open profile'}))
  const profile=view.getByRole('dialog')
  expect(profile.textContent).toContain((game.life.raceLevels+5)+' / 100')
  expect(profile.textContent).toContain('Mage')
  expect(profile.textContent).toContain('Bard')
  fireEvent.click(view.getByText('Close'))
  expect(view.queryByRole('dialog')).toBeNull()
})
