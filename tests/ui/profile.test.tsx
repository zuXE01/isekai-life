// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { makeLife, makeState } from '../helpers/fixtures'
import LifeScreen from '../../src/ui/screens/LifeScreen'

afterEach(cleanup)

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

const open=(patch:Parameters<typeof makeLife>[0])=>{
  const view=render(<LifeScreen game={makeState({life:makeLife(patch)})} content={loadContent()} onAct={vi.fn()} onAgeUp={vi.fn()} onChoose={vi.fn()}/>)
  fireEvent.click(view.getByRole('button',{name:'Open profile'}))
  return {view,dialog:view.getByRole('dialog')}
}

it('reads top to bottom: class, job, mastery, path, ascension, stats, abilities',()=>{
  const {view,dialog}=open({age:30,jobs:[{jobId:'mage',level:4}],focusJob:'mage',
    magic:{awakened:true,knownSchools:['tide'],awakenRolls:0},mastery:{tide:{rank:1,progress:20}},
    flags:{higher_calling:'Sword God'}})
  const text=dialog.textContent!
  const at=['Age 30','Class','Job','Mastery','Arcane path','Ascension','Strength','Abilities','More'].map(word=>text.indexOf(word))
  expect(at.every(n=>n>=0)).toBe(true)
  expect(at).toEqual([...at].sort((a,b)=>a-b))
  expect(text).toContain('Tide · Apprentice')
  expect(text).toContain('Sword God')
  view.unmount()
})

it('lists abilities strongest first without rarity words, and has no appearance editor',()=>{
  const {view,dialog}=open({skills:[{skillId:'second_wind',tier:'common'},{skillId:'iron_body',tier:'unique'}]})
  const names=[...dialog.querySelectorAll('.profile-abilities summary')].map(e=>e.textContent)
  expect(names).toEqual(['Iron Body','Second Wind'])
  expect(dialog.querySelector('.profile-abilities')!.textContent).not.toMatch(/Unique|Common|Rarity/)
  expect(view.queryByText('Customize portrait')).toBeNull()
  view.unmount()
})
