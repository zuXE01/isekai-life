// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { makeLife, makeState } from '../helpers/fixtures'
import { loadContent } from '../../src/content'
import LifeScreen from '../../src/ui/screens/LifeScreen'
import LifeLine from '../../src/ui/components/LifeLine'

it('marks the current age against a finite or open lifespan',()=>{
  const view=render(<LifeLine age={30} lifespan={75}/>)
  expect(view.getByRole('progressbar').style.getPropertyValue('--now')).toBe('40%')
  view.rerender(<LifeLine age={120} lifespan={0}/>)
  expect(view.getByText('Ageless')).toBeTruthy()
  view.unmount()
})
it('shows the decade step and keeps events within each year in story order',()=>{
  const life=makeLife({age:20,raceId:'elf'})
  life.log=[{age:19,text:'Earlier'},{age:20,text:'Choice'},{age:20,text:'Outcome'}]
  const view=render(<LifeScreen game={makeState({life})} content={loadContent()} onAct={vi.fn()} onChoose={vi.fn()} onAgeUp={vi.fn()}/>)
  expect(view.getByRole('button',{name:'Age +10'})).toBeTruthy()
  expect(view.getByLabelText('Chronicle').textContent).toMatch(/Choice.*Outcome.*Earlier/)
  view.unmount()
})
it('keeps the story, ledger, heraldry and actions accessible',()=>{
  const view=render(<LifeScreen game={makeState()} content={loadContent()} onAct={vi.fn()} onChoose={vi.fn()} onAgeUp={vi.fn()}/>)
  for(const name of ['Train','Adventure','People','Gear','World','Age +1']) expect(view.getByRole('button',{name})).toBeTruthy()
  for(const name of ['Chronicle','Stat ledger','Life line']) expect(view.getByLabelText(name)).toBeTruthy()
  expect(view.getByRole('img',{name:/Azure/}).getAttribute('width')).toBe('128')
})
