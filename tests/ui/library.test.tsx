// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Library from '../../src/ui/Library'
import { createSlots } from '../../src/platform/slots'
import { loadContent } from '../../src/content'

it('persists the opening through two reloads and starts the chosen life', async () => {
  localStorage.clear()
  const content = loadContent()
  const show = () => render(<Library slots={createSlots(localStorage)} content={content}/>)
  const click = (name: RegExp) => fireEvent.click(screen.getByRole('button',{name}))
  const first = show()
  click(/Slot 1/)
  click(/Open your eyes/)
  click(/Ask for other gifts/)
  const labels = () => screen.getAllByRole('button',{name:/Choose /}).map(b => b.textContent)
  const gifts = labels()
  first.unmount()
  const second = show()
  expect(labels()).toEqual(gifts)
  expect(screen.queryByText(/Ask for other/)).toBeNull()
  fireEvent.click(screen.getAllByRole('button',{name:/Choose /})[1])
  second.unmount()
  show()
  click(/^Begin$/)
  await screen.findByTestId('age')
  const data = JSON.parse(localStorage.getItem('isekai-life/slot/1')!)
  expect(gifts[1]).toBe('Choose ' + content.skills.find(s => s.id === data.life.cheatSkill)?.name)
})

it('lets you delete a slot that cannot be read', () => {
  localStorage.clear()
  localStorage.setItem('isekai-life/slot/2','{broken')
  const ask=vi.spyOn(window,'confirm').mockReturnValue(true)
  const view=render(<Library slots={createSlots(localStorage)} content={loadContent()}/>)
  expect(view.getByText(/Slot 2 could not be read/)).toBeTruthy()
  fireEvent.click(view.getByRole('button',{name:'Delete slot 2'}))
  expect(localStorage.getItem('isekai-life/slot/2')).toBeNull()
  expect(view.queryByText(/could not be read/)).toBeNull()
  ask.mockRestore()
  view.unmount()
})
it('tells you about an old save it could not open', () => {
  localStorage.clear()
  localStorage.setItem('isekai-life/save','{"version":500}')
  const view=render(<Library slots={createSlots(localStorage)} content={loadContent()}/>)
  expect(view.getByText(/older save could not be opened/)).toBeTruthy()
  view.unmount()
})
