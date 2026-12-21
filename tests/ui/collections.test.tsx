// @vitest-environment jsdom
import { render,fireEvent,cleanup } from '@testing-library/react'
import { it,expect,afterEach } from 'vitest'
import { loadContent } from '../../src/content'
import { createSlots } from '../../src/platform/slots'
import { newGame } from '../../src/engine/life'
import Library from '../../src/ui/Library'
const content=loadContent()
afterEach(()=>{cleanup();localStorage.clear()})
it('only shows unlocked ending stories and lists the current life after its ancestors',()=>{
  const slots=createSlots(localStorage)
  const game=newGame(3,content)
  const [known,hidden]=content.endings
  game.meta.endingsUnlocked=[known.id]
  game.bloodline.ancestors=[{name:'Linn',raceId:'human',age:72,endingId:known.id}]
  game.bloodline.generation=2
  slots.write(1,game)
  const view=render(<Library content={content} slots={slots}/>)
  const family=view.getByText(/Family history/).parentElement!
  expect(family.textContent).toContain('Linn, Human, died at 72')
  expect(family.textContent!.indexOf(game.life.name)).toBeGreaterThan(family.textContent!.indexOf('Linn'))
  fireEvent.click(view.getByRole('button',{name:/Endings/}))
  expect(view.getByText('1 of '+content.endings.length+' endings')).toBeTruthy()
  expect(view.getByText(known.text)).toBeTruthy()
  expect(view.queryByText(hidden.title)).toBeNull()
  expect(view.getAllByText('Locked')).toHaveLength(content.endings.length-1)
})
