// @vitest-environment jsdom
import { fireEvent,render } from '@testing-library/react'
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
  const onAct=vi.fn()
  const view=render(<LifeScreen game={makeState()} content={loadContent()} onAct={onAct} onChoose={vi.fn()} onAgeUp={vi.fn()}/>)
  for(const name of ['Train','Adventure','People','Gear','World','Age +1']) expect(view.getByRole('button',{name})).toBeTruthy()
  for(const name of ['Chronicle','Life line']) expect(view.getByLabelText(name)).toBeTruthy()
  expect(view.getByRole('img',{name:/Azure/}).getAttribute('width')).toBe('128')
  expect(view.queryByLabelText('Stat ledger')).toBeNull()
  fireEvent.click(view.getByRole('button',{name:'Open profile'}))
  expect(view.getByLabelText('Stat ledger')).toBeTruthy()
  fireEvent.click(view.getByText('Customize portrait'))
  fireEvent.click(view.getByLabelText('Next Eyes'))
  fireEvent.click(view.getByRole('button',{name:'Apply'}))
  expect(onAct).toHaveBeenCalledWith({type:'customize',look:expect.any(Array)})
  view.unmount()
})

it('orders, removes and saves routine activities from the dashboard',()=>{
  const onAct=vi.fn()
  const view=render(<LifeScreen game={makeState()} content={loadContent()} onAct={onAct} onChoose={vi.fn()} onAgeUp={vi.fn()}/>)
  const click=(name:RegExp)=>fireEvent.click(view.getByRole('button',{name}))
  click(/^Routine/)
  click(/Strength/)
  click(/Current class/)
  click(/Strength.*Remove/)
  click(/Save routine/)
  expect(onAct).toHaveBeenCalledWith({type:'routine',entries:['train_class']})
  view.unmount()
})
